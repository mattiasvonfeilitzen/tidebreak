# Tillgångar och licenser

Från fas 10 använder spelet externa tillgångar enligt reglerna i
`docs/GAME_DESIGN.md` (avsnitt 1):

- **Hämtat från nätet:** bara CC0, och bara från [Poly Haven](https://polyhaven.com)
  (HDRI, material, modeller) och [ambientCG](https://ambientcg.com) (material).
- **Uppladdade vapenpaket** (`assets/source/`): bara CC0 eller CC BY. CC BY krediteras
  i spelets eftertexter (*Medverkande* i huvudmenyn). Paket med NC, ND eller oklar
  licens används inte och står i tabellen längst ner.
- **Egen design:** arkitekturen, båten, fraktionssymbolerna, alla figurer och allt ljud
  byggs fortfarande av kod.

## Så läggs en tillgång till

1. Lägg till den i `assets/manifest.json` (id, källa, grupp, vad den används till).
   Gruppen är `core` (laddas före första spelbara scen) eller ett zon-id
   (laddas när man närmar sig zonen).
2. Kör `npm run assets`. Det hämtar till `assets/cache/` (ignoreras av git), skalar ner
   till högst 2048 px (1024 px för Låg/mobil), komprimerar texturer till KTX2/Basis och
   modeller till glTF med Meshopt, skriver `public/assets/` och `public/assets/index.json`,
   och uppdaterar tabellen nedan och `src/data/assetCredits.ts`.
3. `tests/assets.test.ts` kontrollerar licenser, källor, att alla filer finns och
   budgeten (under 25 MB före första spelbara scen, under 200 MB totalt).

## Register

Tabellen genereras av `scripts/assets/credits.mjs` – ändra i `assets/manifest.json`.

<!-- generated:start -->
| Id | Typ | Titel | Källa | Upphovsperson | Licens | Används till | Grupp |
|---|---|---|---|---|---|---|---|
| `overcast_soil_puresky` | HDRI | [Overcast Soil (Pure Sky)](https://polyhaven.com/a/overcast_soil_puresky) | Poly Haven | Jarod Guest, Sergej Majboroda | [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/) | mulen himmel för miljöljus | core |
| `concrete_wall_008` | Material | [Concrete Wall 008](https://polyhaven.com/a/concrete_wall_008) | Poly Haven | Dario Barresi, Charlotte Baglioni | [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/) | putsade väggar | core |
| `Concrete034` | Material | [Concrete 034](https://ambientcg.com/view?id=Concrete034) | ambientCG | ambientCG (Lennart Demes) | [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/) | betong, fasader | core |
| `Rust004` | Material | [Rust 004](https://ambientcg.com/view?id=Rust004) | ambientCG | ambientCG (Lennart Demes) | [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/) | rost på plåt och vapendelar | core |
| `Barrel_01` | Modell | [Barrel_01](https://polyhaven.com/a/Barrel_01) | Poly Haven | Jorge Camacho | [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/) | tunna | core |
| `ar181` | Vapenkälla | [AR-181](https://sketchfab.com/3d-models/ar-181-f32fe06215434fb2a159d29343079a1e) | Uppladdat vapenpaket (Sketchfab) | Frostoise | [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/) | vapendelar (mekanism, pipa, kolv, magasin, sikten, ljuddämpare) | core |
| `p35` | Vapenkälla | [Vis P35p pistol](https://sketchfab.com/3d-models/vis-p35p-pistol-babe98e5485241f1971c10544f2ff796) | Uppladdat vapenpaket (Sketchfab) | Virtual Museums of Małopolska | [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/) | vapendelar (slutstycke, grepp, magasin) | core |
| `revolver` | Vapenkälla | [Colt-type revolver](https://sketchfab.com/3d-models/colt-type-revolver-d0c9d2c989134fefb623c62b25a51daf) | Uppladdat vapenpaket (Sketchfab) | Virtual Museums of Małopolska | [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/) | vapendelar (trumma, kolv, pipa) | core |
| `shotgun` | Vapenkälla | [Shotgun](https://sketchfab.com/3d-models/shotgun-3c3ed272927c4f3d83d607b2acbf7aab) | Uppladdat vapenpaket (Sketchfab) | Virtual Museums of Małopolska | [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/) | vapendelar (pipor, kolv, mekanism) | core |

### Uppladdat men inte använt

| Sökväg | Skäl |
|---|---|
| `assets/source/1911/, AK47/, LeverAction/, M14/, MP5/, Mac10/, Tec9/` | Ingen licensfil och ingen licens i filernas metadata (FBX exporterade från Blender, en med Unreal-metadata). Oklar licens – används inte. |
| `assets/source/Flat Guns West/` | Ingen licensfil och ingen licens i .blend-, GLB-, FBX- eller OBJ-filerna. Oklar licens – används inte. |
<!-- generated:end -->
