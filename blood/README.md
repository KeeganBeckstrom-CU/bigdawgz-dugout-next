# Arcade rules in Blood

The rules behind the new Home Run Derby, Steal or Stay, Ace and Gold Glove. The screens and buttons are in
`test/assets/arcade/next.js`; this folder decides what happens.

After a change, from this folder:

```sh
blood test && blood check
BLOOD_CPU=generic blood build arcade.root --target wasm32-unknown-unknown --emit cdylib --opt z -o ../test/assets/arcade/arcade.wasm
```

Built with Blood 0.0.28. The page only needs the built `arcade.wasm`, not Blood itself.

`BLOOD_CPU=generic` keeps SIMD out, so the game also runs on iOS 15 (iPhone 7, 6s and the first SE). Without it, it needs iOS 16.4.
