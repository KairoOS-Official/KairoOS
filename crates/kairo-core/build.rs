fn main() {
    #[cfg(windows)]
    {
        let arch = if std::env::var("CARGO_CFG_TARGET_ARCH")
            .map(|a| a == "x86_64")
            .unwrap_or(false)
        {
            "x64"
        } else {
            "x86"
        };
        let manifest_dir = std::env::var("CARGO_MANIFEST_DIR").expect("CARGO_MANIFEST_DIR not set");
        let native_dir = std::path::Path::new(&manifest_dir)
            .join("native")
            .join(arch);
        println!("cargo:rustc-link-search=native={}", native_dir.display());
        println!("cargo:rustc-link-lib=sdl3");

        let out_dir = std::env::var("OUT_DIR").expect("OUT_DIR not set");
        let dll_src = native_dir.join("SDL3.dll");
        let dll_dst = std::path::Path::new(&out_dir).join("SDL3.dll");
        std::fs::copy(&dll_src, &dll_dst).expect("Failed to copy SDL3.dll to OUT_DIR");

        // Copy SDL3.dll next to the target binary so tests can find it
        let out_path = std::path::Path::new(&out_dir);
        // out/<crate>-<hash>/build -> debug -> target
        let debug_dir = out_path
            .parent() // out/<crate>-<hash>
            .and_then(|p| p.parent()) // build
            .and_then(|p| p.parent()) // debug
            .unwrap_or(out_path);
        let dll_dbg = debug_dir.join("SDL3.dll");
        let _ = std::fs::copy(&dll_src, &dll_dbg);
    }
}
