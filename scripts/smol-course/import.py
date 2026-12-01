# /// script
# requires-python = ">=3.12"
# dependencies = ["markdown-it-py==4.0.0", "pyyaml==6.0.3"]
# ///

"""Convert the pinned English smol-course table of contents into chapter data."""

import json
import re
from pathlib import Path
from urllib.parse import urljoin, urlsplit

import yaml
from markdown_it import MarkdownIt

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / "sources/smol-course"
DOCS = SOURCE / "units/en"
REVISION = (SOURCE / "REVISION").read_text().strip()
BLOB = f"https://github.com/huggingface/smol-course/blob/{REVISION}/"
MARKDOWN = MarkdownIt("commonmark", {"html": True}).enable("table")
LANGUAGES = {"bash": "shellscript", "sh": "shellscript", "python": "python", "xml": "xml", "json": "json", "yaml": "yaml"}


def slug(title):
    return re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-")


def source_url(path):
    return BLOB + path.relative_to(SOURCE).as_posix()


def link_url(destination, path):
    if urlsplit(destination).scheme in {"http", "https"}:
        return destination
    if destination.startswith("#"):
        return source_url(path) + destination
    relative = urlsplit(destination)
    target = path.parent / relative.path
    if not target.suffix:
        for suffix in (".md", ".mdx"):
            if target.with_suffix(suffix).exists():
                destination = relative._replace(path=relative.path + suffix).geturl()
                break
    url = urljoin(source_url(path), destination)
    return url if urlsplit(url).scheme in {"http", "https"} else None


def adapt_embeds(markdown):
    def notebooks(match):
        links = re.findall(r'label:\s*"([^"]+)",\s*value:\s*"([^"]+)"', match[0])
        return "\n\n" + "\n".join(f"- [{label}]({url})" for label, url in links) + "\n\n"

    def image(match):
        src = re.search(r'\bsrc="([^"]+)"', match[0])
        alt = re.search(r'\balt="([^"]+)"', match[0])
        return f"\n\n![{alt[1] if alt else 'Figure'}]({src[1]})\n\n" if src else ""

    def embed(match):
        src = re.search(r'\bsrc="([^"]+)"', match[0])
        return f"\n\n[Interactive example]({src[1]})\n\n" if src else ""

    markdown = re.sub(r"<!--.*?-->", "", markdown, flags=re.S)
    markdown = re.sub(r"<CourseFloatingBanner\b.*?/>", notebooks, markdown, flags=re.S)
    markdown = re.sub(r"<iframe\b.*?</iframe>", embed, markdown, flags=re.S)
    markdown = re.sub(r"<img\b[^>]*>", image, markdown)
    markdown = re.sub(r"</?(?:details|div|center|hfoptions|hfoption)(?: [^>]*)?>", "", markdown)
    markdown = re.sub(r"<summary>(.*?)</summary>", r"\n\n**\1**\n\n", markdown)
    markdown = re.sub(r"^> \[!(\w+)\]\s*$", lambda m: f"> **{m[1].title()}**\n>", markdown, flags=re.M)
    return re.sub(r"(?m)^\$\$\s*\n(.*?)^\$\$\s*$", r"```text\n\1```", markdown, flags=re.S)


def render_inline(children, add_link):
    output = []
    active_link = None
    markers = {"strong_open": "**", "strong_close": "**", "em_open": "*", "em_close": "*"}
    for child in children:
        match child.type:
            case "text":
                output.append(child.content)
            case "softbreak" | "hardbreak":
                output.append(" ")
            case "code_inline":
                output.append(f"`{child.content}`")
            case "link_open":
                active_link = (len(output), child.attrGet("href"))
            case "link_close" if active_link:
                start, destination = active_link
                label = "".join(output[start:]).replace("*", "").replace("`", "")
                add_link(label, destination)
                active_link = None
            case "image":
                add_link(child.content or "Figure", child.attrGet("src"))
            case "html_inline":
                output.append(child.content if child.content.startswith("<http") else "")
            case _:
                output.append(markers.get(child.type, ""))
    return "".join(output).strip()


def read_lesson(path, title, group_id):
    text = path.read_text()
    fences_pattern = r"(^[ \t]*```[^\n]*\n.*?^[ \t]*```[ \t]*(?:\n|$))"
    blocks = re.split(fences_pattern, text, flags=re.M | re.S)
    adapted = "".join(block if index % 2 else adapt_embeds(block) for index, block in enumerate(blocks))
    tokens = MARKDOWN.parse(adapted)
    parts, resources, sections = [], {}, []
    heading = title
    first_section_heading = None
    heading_counts = {}
    in_list_item = False
    table_row = None
    in_header_row = False

    def add_link(label, destination):
        if destination and (url := link_url(destination, path)):
            resources.setdefault(url, label or "Resource")

    def flush(code=None, language=None):
        nonlocal first_section_heading
        if not parts and not resources and code is None:
            return
        transcript = "\n\n".join(parts).strip() or f"{heading}."
        section_heading = re.sub(r"[*`]", "", first_section_heading or heading)
        count = heading_counts.get(section_heading, 0) + 1
        heading_counts[section_heading] = count
        section = {
            "id": f"{group_id}-{len(sections) + 1:02d}",
            "title": section_heading if count == 1 else f"{section_heading} (Part {count})",
            "transcript": transcript,
            "resources": [{"label": label, "url": url} for url, label in resources.items()],
        }
        if not sections:
            section["resources"].insert(0, {"label": "Original lesson", "url": source_url(path)})
        if code is not None:
            section.update(code=code, codeLanguage=language or "text")
        sections.append(section)
        parts.clear()
        resources.clear()
        first_section_heading = None

    previous = None
    fences = 0
    for token in tokens:
        match token.type:
            case "inline":
                prose = render_inline(token.children, add_link)
                if prose and previous.type == "heading_open":
                    if previous.tag != "h1" and sum(len(p.split()) for p in parts) > 160:
                        flush()
                    heading = prose
                    first_section_heading = first_section_heading or heading
                    parts.append(f"**{prose}**")
                elif prose and table_row is not None:
                    table_row.append(prose)
                elif prose:
                    parts.append(f"- {prose}" if in_list_item else prose)
                    in_list_item = False
            case "fence" | "code_block":
                language = token.info.split()
                language = LANGUAGES.get(language[0], "text") if len(language) == 1 else "text"
                flush(token.content.rstrip("\n"), language)
                fences += 1
            case "list_item_open":
                in_list_item = True
            case "list_item_close":
                in_list_item = False
            case "thead_open":
                in_header_row = True
            case "thead_close":
                in_header_row = False
            case "tr_open":
                table_row = []
            case "tr_close":
                if not in_header_row and table_row:
                    parts.append("- " + ". ".join(table_row))
                table_row = None
            case "html_block":
                assert not token.content.strip(), f"Unconverted embed in {path}: {token.content[:80]}"
        previous = token
    flush()
    assert sections, f"No lesson content in {path}"
    assert sum("code" in section for section in sections) == fences
    return sections


def main():
    outline = yaml.safe_load((DOCS / "_toctree.yml").read_text())
    for unit in outline:
        number, title = unit["title"].split(". ", 1)
        chapter_id = "smol-" + slug(title)
        if chapter_id == "smol-model-evaluation" and all(
            lesson["title"] == "Coming soon!" for lesson in unit["sections"]
        ):
            # The player's Evaluation Lab fills this slot in the pinned edition.
            continue
        groups = []
        for lesson in unit["sections"]:
            stem = DOCS / lesson["local"]
            path, = stem.parent.glob(stem.name + ".md*")
            if lesson["title"] == "Coming soon!":
                continue
            group_id = slug(lesson["title"])
            groups.append({"id": group_id, "title": lesson["title"], "sections": read_lesson(path, lesson["title"], group_id)})
        target = ROOT / "content" / chapter_id
        target.mkdir(parents=True, exist_ok=True)
        data = {"id": chapter_id, "title": unit["title"], "order": int(number), "comingSoon": not groups, "groups": groups}
        (target / "data.json").write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n")
        (target / "index.ts").write_text(
            'import { smolChapter } from "../smol-course"\n'
            'import data from "./data.json"\n\n'
            'export default smolChapter(data)\n'
        )
        print(f"{chapter_id}: {len(groups)} lessons, {sum(len(group['sections']) for group in groups)} sections")


if __name__ == "__main__":
    main()
