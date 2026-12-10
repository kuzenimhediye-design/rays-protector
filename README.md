# RAYS PROTECTOR

Lua source hosting and Roblox Luau obfuscation platform.

## Obfuscation engine

The Obfuscate page uses [Prometheus by Elias Oelschner](https://github.com/prometheus-lua/Prometheus), an AST-based Lua obfuscator. The service invokes its CLI with the `--LuaU` target and offers the upstream `Medium` and `Strong` presets. Luau support is still evolving; generated scripts must be tested in Roblox before use.

**Required attribution:** Based on Prometheus by Elias Oelschner, https://github.com/prometheus-lua/Prometheus

This attribution is also shown in the public Obfuscate page. The generated output starts with the RAYS PROTECTOR ASCII credit banner.

## Features

- Existing Lua/TXT source hosting and Loadstring URL generation
- `.lua` file upload or pasted Luau source for obfuscation
- Prometheus `Medium` and `Strong` presets
- Direct `.obfuscated.lua` download
- 1 MB upload limit and API rate limiting
- Railway deployment support

## Deploy

The Docker image installs Lua 5.1 and Prometheus v0.2.3 during build. Railway should build from the repository Dockerfile. Keep the existing persistent volume mounted at `/data` for hosted scripts.

Environment variables:

- `PORT` — provided by Railway
- `DATA_DIR` — defaults to `/data`
- `PROMETHEUS_DIR` — defaults to `/opt/Prometheus`
- `LUA_BIN` — defaults to `lua5.1`

## Notes

Obfuscation increases source readability resistance; it cannot guarantee that code will never be recovered or that every script will behave identically after transformation. Test outputs in the intended Roblox Luau environment.


## İki obfuscation motoru

- Prometheus: mevcut LuaU dönüşüm seçeneği.
- Mjolnir: ayrı, deneysel motor seçeneği; Docker imajı oluşturulurken resmi GitHub deposundan kurulur.

Mjolnir kaynağı: https://github.com/acooldood/Mjolnir (Apache License 2.0; kaynak deposundaki LICENSE dosyası korunur). Mjolnir deposu Luau modu için uyumluluk uyarısı içerir; bu nedenle çıktıyı kullanmadan önce Roblox Studio/oyun ortamında test edin.
