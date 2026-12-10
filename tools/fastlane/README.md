fastlane documentation
----

# Installation

Make sure you have the latest version of the Xcode command line tools installed:

```sh
xcode-select --install
```

For _fastlane_ installation instructions, see [Installing _fastlane_](https://docs.fastlane.tools/#installing-fastlane)

# Available Actions

### build

```sh
[bundle exec] fastlane build
```

Build the specified application for Android or iOS.



Required parameters:

- `app`: application directory name (e.g. `students`).

- `platform`: `android` or `ios`.



Examples (run from `tools/`):

- `bundle exec fastlane build app:students platform:android`

- `bundle exec fastlane build app:students platform:ios`

### release

```sh
[bundle exec] fastlane release
```

Release the specified application to the target store.



Required parameters:

- `app`: application directory name (e.g. `students`).

- `platform`: `android` or `ios`.



Examples (run from `tools/`):

- `bundle exec fastlane release app:students platform:android`

- `bundle exec fastlane release app:students platform:ios`



Requires valid signing and store authentication credentials.

### apk

```sh
[bundle exec] fastlane apk
```



----

This README.md is auto-generated and will be re-generated every time [_fastlane_](https://fastlane.tools) is run.

More information about _fastlane_ can be found on [fastlane.tools](https://fastlane.tools).

The documentation of _fastlane_ can be found on [docs.fastlane.tools](https://docs.fastlane.tools).
