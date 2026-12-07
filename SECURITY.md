# Security and privacy

The app's main promise is that a user's tax data never leaves their iPhone. A problem with that
promise is a security problem.

## What to report privately

- Any way a user's data could leave the device: network code, a third-party library or
  resource, or a web view that loads anything other than the app's own files.
- Any way a user's data could be logged or written to disk where the app says it is not.
- A crafted document (a PDF or an image) that crashes the app, or makes it show something the
  user did not provide.
- Text from the language model reaching the screen without passing its guards
  ([docs/DECISIONS.md](docs/DECISIONS.md), D-81).
- A vendored file that does not match its recorded checksum.
- Real personal data that someone posted in this repository by mistake.

A tax result that looks wrong is not a security problem. Report it in a normal issue with the
"Wrong result" form, using made-up numbers.

## How to report

Use GitHub's private reporting: on the repository's **Security** tab, choose **Report a
vulnerability**. Please do not open a public issue for these.

**Never include a real tax document or real personal data**, even in a private report. Reproduce
the problem with synthetic data (see [CONTRIBUTING.md](CONTRIBUTING.md)).

You will get an acknowledgement, and then a fix or an explanation, as soon as the maintainer can.
This is a one-person project, so please allow some time.

## Supported versions

The app has not been released. Only the `main` branch is supported.
