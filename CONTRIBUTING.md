# Contributing

Thank you for your valuable contribution and dedication to improving this project! We greatly appreciate your involvement. To ensure a smooth and cohesive collaboration, we have provided some guidelines to help you get started. Kindly take a moment to review them before submitting your contributions. Your efforts will undoubtedly make this project even better, and we look forward to working together on its success!.

## Code of Conduct

This project is governed by the [Contributor Covenant Code of Conduct](./CODE_OF_CONDUCT.md). By participating, you are expected to adhere to it.

## Open Development

All work happens directly on GitHub. Both core team members and external contributors send pull requests which go through the same code review process.

## Semantic Versioning

This project follows semantic versioning. We release patch versions for bug fixes or other changes that do not change the behavior of the API, minor versions for new features that are backward-compatible, and major versions for any breaking changes.

Every significant change is documented in the changelog file.

## Reporting Issues

Welcome to @spark-ui/monorepo! We value your feedback and contributions to make this project better. If you encounter any bugs or have feature requests, please use [Github issues]() issues to submit them.

Before reporting an issue, we ask you to:
'

1. **Search for Similar Issues** : Ensure you have searched through our existing issues to see if the problem or feature request has already been addressed or is under discussion.

2. **Reproduce the Bug** : If reporting a bug, please provide the minimum code required to reproduce the issue. This will help us understand and resolve the problem more efficiently.

3. **Describe Feature Requests** : For feature requests, please describe the desired functionality and any additional context that might be helpful.

Your participation and attention to these guidelines will help us maintain a more organized and effective development process.

## Commit Guidelines

Commit messages are required to follow the [conventional-changelog standard](https://www.conventionalcommits.org/en/v1.0.0/):

```bash
<type>[optional scope]: <description>

[optional body]

[optional footer(s)]
```

👉 [Commit example](https://github.com/unocss/unocss/releases/tag/v0.39.0)

### Commit types

The following is a list of commit types:

### Commit Types:

- 'feat': Adding a new snippet or significant functionality.

- 'fix': Addressing bugs or issues.

- 'docs': Commits related to documentation changes.

- 'style': Commits related to code formatting, styling, or theming.

- 'refactor': Code changes that enhance the library's structure without introducing new features or fixing bugs.

- perf: Commits aimed at improving performance.

- test: Commits related to testing.

- chore: Other commits not affecting source or test files directly.

## Documentation deployments

GitHub Actions checks each push to `dev` and runs the test suite on Linux, macOS, and
Windows. Once all checks pass, it publishes the VitePress build to Cloudflare Pages. The deploy job
compares the homepage, setup guide in HTML and Markdown, and API catalog at
[ui.selemon.dev](https://ui.selemon.dev/) with the files in the build artifact.

Production uses the `cloudflare-pages` GitHub environment. Keep `CLOUDFLARE_ACCOUNT_ID` and
`CLOUDFLARE_API_TOKEN` there. When rotating the token, limit it to Cloudflare Pages edit
access in the hosting account. Leave automatic Git builds off in Pages to avoid duplicate
deployments.

## Releases

Use a clean `dev` checkout with Node 22 and bun. Preview the next major release before making any changes:

```sh
bun run release:major --dry-run
```

`release:major` computes the next major from `package.json`. To select a specific version instead:

```sh
node scripts/release.ts 2.1.0 --dry-run
```

Remove `--dry-run` only when ready to update the manifest and changelog, create a commit and tag, and push them to `origin`. Current versions and existing tags are rejected before any writes. The tag-triggered workflow creates the GitHub release only after validation passes.

## License

By contributing your code to the repository, you agree to license your contribution under the [MIT license](./LICENSE).
