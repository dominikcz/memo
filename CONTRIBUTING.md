# Contributing

Reports of mistakes, also in translations, are welcome as [issues](https://github.com/dominikcz/memo/issues). Before you write code, please open an issue too, so that we can agree on what to do.

## Changes to the code

- [TECHNICAL.md](TECHNICAL.md) describes the structure of the code and how to run it.
- `npm run check`, `npm run lint`, `npm run test:unit -- --run` and `npm run test:e2e` have to pass. Add a test for what you change.
- Name every new library, and any code or picture that is not yours, together with its license. It has to be compatible with the GNU General Public License, version 3.

## License of your contribution

You keep the copyright to what you contribute. By contributing, you agree that:

- it is available under the same terms as Memo: the [GNU General Public License](LICENSE), version 3 or any later version, with the [app store exception](APP-STORE-EXCEPTION.md)
- Dominik Czechowski, the author of Memo, may also release it as part of Memo under another license approved by the [Open Source Initiative](https://opensource.org/licenses)

Confirm it by signing off every commit with `git commit -s`. The line `Signed-off-by` it adds also means that you have the right to contribute the code, as described in the [Developer Certificate of Origin](https://developercertificate.org).
