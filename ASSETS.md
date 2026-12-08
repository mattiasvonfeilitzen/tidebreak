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
| `industrial_sunset_puresky` | HDRI | [Industrial Sunset (Pure Sky)](https://polyhaven.com/a/industrial_sunset_puresky) | Poly Haven | Jarod Guest, Sergej Majboroda | [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/) | skymning och gryning i miljöljuset | core |
| `kloppenheim_07_puresky` | HDRI | [Kloppenheim 07 (Pure Sky)](https://polyhaven.com/a/kloppenheim_07_puresky) | Poly Haven | Greg Zaal, Jarod Guest | [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/) | mulen natt med stadsljus i miljöljuset | core |
| `mud_road_puresky` | HDRI | [Mud Road (Pure Sky)](https://polyhaven.com/a/mud_road_puresky) | Poly Haven | Sergey Rudavin, Jarod Guest | [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/) | tung storm-himmel i miljöljuset | core |
| `overcast_soil_puresky` | HDRI | [Overcast Soil (Pure Sky)](https://polyhaven.com/a/overcast_soil_puresky) | Poly Haven | Jarod Guest, Sergej Majboroda | [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/) | mulen himmel för miljöljus | core |
| `Asphalt026C` | Material | [Asphalt 026 C](https://ambientcg.com/view?id=Asphalt026C) | ambientCG | ambientCG (Lennart Demes) | [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/) | sprucken asfalt på gator och gårdar | core |
| `Bricks085` | Material | [Bricks 085](https://ambientcg.com/view?id=Bricks085) | ambientCG | ambientCG (Lennart Demes) | [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/) | tegelfasader | core |
| `brown_leather` | Material | [Brown Leather](https://polyhaven.com/a/brown_leather) | Poly Haven | Rob Tuytel | [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/) | läder i jackor, bälten, remmar och kängor | core |
| `concrete_wall_008` | Material | [Concrete Wall 008](https://polyhaven.com/a/concrete_wall_008) | Poly Haven | Dario Barresi, Charlotte Baglioni | [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/) | putsade väggar | core |
| `Concrete034` | Material | [Concrete 034](https://ambientcg.com/view?id=Concrete034) | ambientCG | ambientCG (Lennart Demes) | [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/) | betong, fasader | core |
| `CorrugatedSteel007A` | Material | [Corrugated Steel 007 A](https://ambientcg.com/view?id=CorrugatedSteel007A) | ambientCG | ambientCG (Lennart Demes) | [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/) | korrugerad plåt på lagerhus, skjul och containrar | core |
| `denim_fabric_05` | Material | [Denim Fabric 05](https://polyhaven.com/a/denim_fabric_05) | Poly Haven | colormass, Rico Cilliers | [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/) | denim i byxor och västar | core |
| `Fabric019` | Material | [Fabric 019](https://ambientcg.com/view?id=Fabric019) | ambientCG | ambientCG (Lennart Demes) | [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/) | stickad ull i mössor, halsdukar och tröjor | core |
| `Fabric045` | Material | [Fabric 045](https://ambientcg.com/view?id=Fabric045) | ambientCG | ambientCG (Lennart Demes) | [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/) | kanvas och arbetsväv i jackor, rockar och huvor | core |
| `Fabric062` | Material | [Fabric 062](https://ambientcg.com/view?id=Fabric062) | ambientCG | ambientCG (Lennart Demes) | [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/) | kypert i skjortor och byxor | core |
| `green_metal_rust` | Material | [Green Metal Rust](https://polyhaven.com/a/green_metal_rust) | Poly Haven | Rob Tuytel | [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/) | vapen: nött, flagnande färg på plåt, lådor och skal | core |
| `Ground081` | Material | [Ground 081](https://ambientcg.com/view?id=Ground081) | ambientCG | ambientCG (Lennart Demes) | [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/) | grus, slam och rasmassor på sjöbotten och tomter | core |
| `Metal038` | Material | [Metal 038](https://ambientcg.com/view?id=Metal038) | ambientCG | ambientCG (Lennart Demes) | [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/) | vapen: repat blankt stål (rör, klammor, pipor) | core |
| `MetalPlates013` | Material | [Metal Plates 013](https://ambientcg.com/view?id=MetalPlates013) | ambientCG | ambientCG (Lennart Demes) | [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/) | rostigt stål, plåtar och balkar | core |
| `Planks037A` | Material | [Planks 037 A](https://ambientcg.com/view?id=Planks037A) | ambientCG | ambientCG (Lennart Demes) | [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/) | väderbitna plankor på bryggor och däck | core |
| `Plastic013B` | Material | [Plastic 013 B](https://ambientcg.com/view?id=Plastic013B) | ambientCG | ambientCG (Lennart Demes) | [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/) | repig plast i hjälmar, masker och rustning | core |
| `rough_wood` | Material | [Rough Wood](https://polyhaven.com/a/rough_wood) | Poly Haven | Rob Tuytel | [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/) | vapen: slitet trä (kolvar, handtag) | core |
| `Rubber004` | Material | [Rubber 004](https://ambientcg.com/view?id=Rubber004) | ambientCG | ambientCG (Lennart Demes) | [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/) | gummi i masker, stövlar och handskar | core |
| `Rust004` | Material | [Rust 004](https://ambientcg.com/view?id=Rust004) | ambientCG | ambientCG (Lennart Demes) | [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/) | rost på plåt och vapendelar | core |
| `scuba_suede` | Material | [Scuba Suede](https://polyhaven.com/a/scuba_suede) | Poly Haven | colormass, Rico Cilliers | [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/) | neopren i dykdräkter och huvor | core |
| `white_rough_plaster` | Material | [White Rough Plaster](https://polyhaven.com/a/white_rough_plaster) | Poly Haven | Rob Tuytel | [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/) | vapen: salt- och kalkavlagringar (mask över delarna) | core |
| `Barrel_01` | Modell | [Barrel_01](https://polyhaven.com/a/Barrel_01) | Poly Haven | Jorge Camacho | [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/) | rostig oljetunna (ersätter den procedurella tunnan) | core |
| `old_tyre` | Modell | [Old Tyre](https://polyhaven.com/a/old_tyre) | Poly Haven | MP | [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/) | gammalt bildäck på tak och kajer | core |
| `painted_wooden_chair_01` | Modell | [Painted Wooden Chair 01](https://polyhaven.com/a/painted_wooden_chair_01) | Poly Haven | Kuutti Siitonen | [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/) | målad trästol | core |
| `painted_wooden_table` | Modell | [Painted Wooden Table](https://polyhaven.com/a/painted_wooden_table) | Poly Haven | Kirill Sannikov | [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/) | målat träbord i bosättningar och lägenheter | core |
| `plastic_monobloc_chair_01` | Modell | [Plastic Monobloc Chair 01](https://polyhaven.com/a/plastic_monobloc_chair_01) | Poly Haven | Kuutti Siitonen | [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/) | vit plaststol | core |
| `ar181` | Vapenkälla | [AR-181](https://sketchfab.com/3d-models/ar-181-f32fe06215434fb2a159d29343079a1e) | Uppladdat vapenpaket (Sketchfab) | Frostoise | [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/) | delar till ihopsatta vapen: mekanismhus, toppskena, pipmantel, handskydd, magasin, handstopp, avtryckare, laddhandtag, sidoplåt, reflexsikte, korn, ratt, kolvplatta | core |
| `p35` | Vapenkälla | [Vis P35p pistol](https://sketchfab.com/3d-models/vis-p35p-pistol-babe98e5485241f1971c10544f2ff796) | Uppladdat vapenpaket (Sketchfab) | Virtual Museums of Małopolska | [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/) | delar till ihopsatta vapen: slutstycke, ram (magasinet används inte) | core |
| `revolver` | Vapenkälla | [Colt-type revolver](https://sketchfab.com/3d-models/colt-type-revolver-d0c9d2c989134fefb623c62b25a51daf) | Uppladdat vapenpaket (Sketchfab) | Virtual Museums of Małopolska | [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/) | delar till ihopsatta vapen: ram, trumma, kolv (pipan används inte) | core |
| `shotgun` | Vapenkälla | [Shotgun](https://sketchfab.com/3d-models/shotgun-3c3ed272927c4f3d83d607b2acbf7aab) | Uppladdat vapenpaket (Sketchfab) | Virtual Museums of Małopolska | [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/) | delar till ihopsatta vapen: pipa, framstock, lås, kolv | core |

### Uppladdat men inte använt

| Sökväg | Skäl |
|---|---|
| `assets/source/1911/, AK47/, LeverAction/, M14/, MP5/, Mac10/, Tec9/` | Ingen licensfil och ingen licens i filernas metadata (FBX exporterade från Blender, en med Unreal-metadata). Oklar licens – används inte. |
| `assets/source/Flat Guns West/` | Ingen licensfil och ingen licens i .blend-, GLB-, FBX- eller OBJ-filerna. Oklar licens – används inte. |
<!-- generated:end -->
