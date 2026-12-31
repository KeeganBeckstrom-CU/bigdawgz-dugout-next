# Arcade rules in Blood

The rules behind the new Home Run Derby, Steal or Stay, Ace and Gold Glove. The screens and buttons are in
`test/assets/arcade/next.js`; this folder decides what happens.

After a change, from this folder:

```sh
blood test && blood check
blood build arcade.root --target wasm32-unknown-unknown --emit cdylib --opt z -o ../test/assets/arcade/arcade.wasm
```

Built with Blood 0.0.28. The page only needs the built `arcade.wasm`, not Blood itself.
