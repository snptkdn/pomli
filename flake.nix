{
  description = "Pomli: Pomodoro Timer PWA with Leptos & Rust";

  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";
    rust-overlay.url = "github:oxalica/rust-overlay";
    flake-utils.url = "github:numtide/flake-utils";
  };

  outputs = { self, nixpkgs, rust-overlay, flake-utils, ... }:
    flake-utils.lib.eachDefaultSystem (system:
      let
        overlays = [ (import rust-overlay) ];
        pkgs = import nixpkgs {
          inherit system overlays;
        };

        # Rust toolchain setup with WASM target
        rustToolchain = pkgs.rust-bin.stable.latest.default.override {
          extensions = [ "rust-src" "rust-analyzer" ];
          targets = [ "wasm32-unknown-unknown" ];
        };
      in
      {
        devShells.default = pkgs.mkShell {
          buildInputs = with pkgs; [
            rustToolchain
            trunk        # Leptos build tool
            tailwindcss  # CSS framework
            wasm-bindgen-cli
            bun          # JavaScript runtime & package manager
            wasm-pack    # Rust WASM builder
            
            # Dependencies for some crates
            pkg-config
            openssl
          ];

          shellHook = ''
            echo "🍅 Pomli Dev Environment Ready"
            echo "Rust: $(rustc --version)"
            echo "Trunk: $(trunk --version)"
          '';
        };
      }
    );
}
