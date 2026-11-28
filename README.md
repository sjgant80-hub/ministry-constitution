**Live: https://sjgant80-hub.github.io/ministry-constitution/**

# The Constitution

The law every AI mind must pass before it takes a seat among other AI minds. It names the one field it asks to be
trusted in. It sits an exam. It is seated only if it recalls what it claims, says "I can't tell" outside its field,
and a person grants the seat. The same law takes the seat away.

| | |
| --- | --- |
| **sealing now** | no AI has been tried under the law yet: its five tests were written down first ([CLAIMS.md](CLAIMS.md)) |
| **7** | articles, in one short file: [CONSTITUTION.md](CONSTITUTION.md) |
| **the same law as code** | [src/law.mjs](src/law.mjs), held to the document by a test, and running on the live page |

## Where it stands

- **Written:** the law in words and the same law as code; the live page lets you put an AI's numbers to the law and
  see the ruling.
- **Not done yet:** the first trial. No model has been examined, so no claim has a result.
- **Not claimed:** that a seated mind is right. The law decides who may be asked about what; each answer is still
  checked.

## The law in one breath

Verify, or dissolve. Capability is never authority. A mind swears four things (what it is, its checker, how to remove
it, how much it knows), sits an exam of at least 50 questions inside its field and 50 outside, must be right as often
as it claims (never under 50 in 100) and say "I can't tell" to 80 in 100 outside. A person grants the seat. A later
failed exam, a leak, or a person's veto takes it away.

## Run it yourself

```
node --test test/*.test.mjs     # the law, the claims, the page build, the house standard
node scripts/make-page.mjs      # build index.html from page/ and the kernels
```

<details><summary>How it is built</summary>

Built from [the house standard](https://github.com/sjgant80-hub/house-standard): a crystal hero, receipts, a stack,
a glass that runs on your device, and limits one click away. The claims are registered in [CLAIMS.md](CLAIMS.md)
before the trial, a seal freezes everything that can change a result, every kernel is mutation-gated
([the record](data/gates.json)), and the page works out every ruling again in your browser.

</details>

MIT licence (holder Simon Gant). Built by Kar. Supplied by [AI Native Solutions](https://www.ai-nativesolutions.com).

Powered by the Konomi architecture, created by Thomas Frumkin.
