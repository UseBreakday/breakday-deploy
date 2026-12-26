# Contributing

1. Pick an open issue, or open one to agree on the idea first.
2. Fork the repo and make a branch.
3. Run the whole journey, as the README explains.
4. Open a pull request that says what changed and why.

## Changing a version

Put the new commit in `versions.env`, and nowhere else. The pull request only passes if all the parts still work together on Testnet.

## Please keep to these

- Never commit a key, a password or `.env.local`.
- Keep everything on Testnet.
- Pin GitHub Actions to a full commit.
- Don't make a check easier just to get it passing. Say what broke instead.
