# System design guide

50 system design lessons in one place, from the basics to URL shorteners, chat, payments, Uber, Netflix and ChatGPT.

Read it at https://satwikkkkk.github.io/system-design-guide/

- Every lesson opens with a one-minute summary, followed by the full chapters, diagrams and code.
- 63 practice problems from HLD Arena, each with a worked answer.
- 1,306 practice questions, a word list of 1,186 terms, search across every chapter and a load estimator.
- Progress and settings stay in your browser.

## Video notes

Seven long system design videos rewritten as lessons, one page each: https://satwikkkkk.github.io/system-design-guide/videos/

They live in [`videos/`](videos). The notes are written in our own words and link back to each creator's video. Credits are in [`videos/NOTICE.txt`](videos/NOTICE.txt).

## Run it locally

It is plain HTML, CSS and JavaScript with no build step. Serve the folder, because browsers block it from loading lessons when opened as a file:

```
python3 -m http.server
```

## Credits and license

The lessons are adapted from [System Design Notes](https://coderraj07.github.io/system-design-notes/index.html) by [coderraj07](https://github.com/coderraj07/system-design-notes), which builds on [The HLD Handbook](https://hld.handbook.academy/curriculum/case-studies/). The content is shared under [CC BY-SA 4.0](LICENSE), like its source. The look adapts Panery's landing page. See `THIRD-PARTY-NOTICES.txt` for that license, the fonts and the list of changes.
