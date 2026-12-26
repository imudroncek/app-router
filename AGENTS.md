# App Router — development instructions

- Keep this project a small static website: Vite, TypeScript (strict), Preact class components with state. No functional UI components, hooks, service workers, or PWA dependencies.
- Make the code easy to understand for junior developers, including non-native English speakers. Use descriptive names, simple control flow, typed props and state, and JSDoc for classes, public functions, and non-obvious methods.
- Keep the root-relative application destinations separate from the relative Vite base path (./). The catalogue contains live paths only. Preview adds /preview before the app path, for both links and icons.
- Preserve the external JSON schema and don't hard-code a production app list. Treat external data as untrusted. Do not silently fall back to live icons in preview mode.
- Keep responsive two-column mobile layout, keyboard access, system light/dark mode, and clear preview indication. Avoid unnecessary dependencies.
- Run npm ci, npm test and npm run build before reporting a completed change. Report limitations and failures honestly.
- GitHub is the source of truth once initialized. For every completed change, create a scoped branch, commit, push and open or update a pull request against master. Never merge or deploy without the owner's approval.
- Use semantic versioning (MAJOR.MINOR.PATCH). Every PR needs a version bump in package.json and package-lock.json. New features and user-visible UI changes bump MINOR; bug fixes, documentation and maintenance bump PATCH. Change MAJOR only with explicit owner approval.
- Use npm version minor --no-git-tag-version or npm version patch --no-git-tag-version. Verify the default branch version first. Do not tag an unmerged feature branch.
- After merge, .github/workflows/version-tag.yml creates and verifies vMAJOR.MINOR.PATCH on the merged commit. Never move an existing tag. Report the PR link, version and check results, and verify the tag after merge.
- Keep generated dist/, node_modules/, and secrets out of Git.
