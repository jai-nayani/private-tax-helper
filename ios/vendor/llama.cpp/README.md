# llama.cpp v1.1.1 (D-128)

The model runtime of the iPhone app (D-120 c), as source. `llama.cpp-v1.1.1.tar.gz` is the
release's source archive exactly as GitHub serves it
(`https://github.com/ggml-org/llama.cpp/archive/refs/tags/v1.1.1.tar.gz`), not modified. Its embedded
commit is `1579b02545274244eb159d204218d8dfab37baf0`; `SHA256SUMS` holds its hash. Licence: MIT (the
`LICENSE` file inside the archive).

`ios/scripts/build-llama.mjs` (T-MOB-05a) checks the hash, unpacks the archive under `ios/build/`,
runs its `build-xcframework.sh ios-sim ios-device` with `GGML_METAL_EMBED_LIBRARY=OFF`, and puts the
result in `ios/Frameworks/llama.xcframework` (not committed). The build needs no network. It needs
Apple's Metal Toolchain (`xcodebuild -downloadComponent MetalToolchain`) to precompile the GPU code.

Never edit the archive. A new version is a new archive, a new hash and a decision.
