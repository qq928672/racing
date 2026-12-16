# 街角大競速素材索引

## 車輛

製作與匯出採公尺。Blender 車頭為 +Y、上方 +Z。網頁車頭為 −Z、上方 +Y。輪距、軸距及輪徑為建模估值。車身、輪組、骨盆下方的腿部、軀幹、頭盔及握把位置分開管理。手臂由 Three.js 按肩膀和手套位置連接，轉向使用前輪轉軸。車手姿勢為簡化關節動畫，未使用完整人體骨架。

| 車款 | 軸距 / 輪距 / 輪徑（m） | 原檔與遊戲模型 | 斜前方實機圖 |
|---|---|---|---|
| 辦公室椅 | 0.57 / 0.57 / 0.13 | [GLB](../public/assets/vehicles/chair/chair.glb) | [五輪椅](../art-source/vehicles/chair/view.jpg) |
| 代步車 | 0.984 / 0.66 / 0.32 | [GLB](../public/assets/vehicles/vehicle-01/vehicle-01.glb) | [棚頂型](../art-source/vehicles/vehicle-01/view.jpg) |
| 購物車 | 0.84 / 0.56 / 0.162 | [GLB](../public/assets/vehicles/cart/cart.glb) | [網籃車](../art-source/vehicles/cart/view.jpg) |
| 野狼 | 1.275 / 單軌 / 0.602 | [GLB](../public/assets/vehicles/vehicle-05/vehicle-05.glb) | [檔車](../art-source/vehicles/vehicle-05/view.jpg) |
| 碰碰車 | 1.04 / 0.94 / 0.28 | [GLB](../public/assets/vehicles/bumper/bumper.glb) | [碰碰車](../art-source/vehicles/bumper/view.jpg) |

使用者提供的照片與原車身對照圖僅存於本機開發目錄，未授權外部再散布。新版保留四輪、棚架、網籃、酒紅護殼與扶手，照片未顯示的底盤、座椅背面及轉向機構為估算。無實測尺寸，無其他車款多視角照片。野狼採經典街車外形，無廠牌標誌，遊戲中自動變速。其他四款自製。單一車款的尺寸與操控來源為 src/game/vehicles 下對應 JSON，網頁按其中 id 尋找 GLB。

[GLB](../public/assets/vehicles/dodgem/dodgem.glb) · [實機圖](../art-source/vehicles/dodgem/view.jpg)

遊樂園雙座造型，只有一位車手，軸距與輪距各 1.04 m，輪徑 0.28 m。獨立的寬防撞圈、雙座椅、方向盤、集電桿與燈帶由 art-source/dodgem.py 生成。與原款一起參加抽車。用 `blender -b --factory-startup -P art-source/rush.py -- dodgem` 可單獨重建。

## 賽道

| 場景 | 場景 ID | 網頁模型、碰撞、預覽、路線 |
|---|---|---|
| 停車場 | garage | [檔案](../public/assets/tracks/garage/) |
| 菜市場 | market | [檔案](../public/assets/tracks/market/) |
| 辦公室 | office | [檔案](../public/assets/tracks/office/) |
| 國際機場 | airport | [檔案](../public/assets/tracks/airport/) |
| 深夜山道 | summit | [檔案](../public/assets/tracks/summit/) |

場景依委託的生活空間與路線描述原創設計。地下停車場在 art-source/parking.py 用連結網格生成車身、柱列、管路和燈具，Three.js 將相同網格實例化，依視距篩選並計算地面燈光反射。反射為著色器近似。Blender 依每 54 m 分區合併幾何，存放頂點色、道路 UV、家具、建物與路牌。Three.js 補路面材質、光線、遠山、行人與特效。路面共用 [Poly Haven Asphalt 02](https://polyhaven.com/a/asphalt_02) 的 CC0 貼圖。聲音和音樂由 audio.ts 合成。Three.js、Rapier 授權檔隨網站發布。舊街區資料、舊車款及原始攝影不在部署包內。

art-source/districts.py 生成機場、攤販、辦公部門及山道景物，配合 src/game/tracks/zones.json 與 src/render/neighborhood.ts 的標牌。客機與機艙採適合賽車的簡化比例。山道頭燈與氣候由 mountain.ts 繪製。tyres.ts 以動態胎紋網格及程序材質生成胎煙和水霧，未引入第三方粒子包。

Blender 原檔與驗收截圖保留在本機。儲存庫提供生成腳本與遊戲執行所需的 GLB。

## 重建

在專案根目錄以 Blender 4.3.2 執行。一般遊玩與建置無需 Blender。以下腳本會重寫對應生成檔，手動編修請先另存。

1. `node art-source/routes.mjs` 匯出五份 route.json 與選關用的抽稀路線 catalog.json。
2. `blender -b --factory-startup -P art-source/courses.py -- gray` 只輸出碰撞。將 gray 改為 all 可連同景物及 .blend 一併更新，或指定單一 ID。
3. 代步車底模沿用 art-source/vehicles/vehicle-01/body.glb。依序用 `blender -b --factory-startup -P` 執行 art-source/build.py、art-source/fleet.py、art-source/rush.py，依次生成棚頂車、野狼、其餘四車與六組分件車手。models.mjs 為舊底模工具。
4. `node docs/studio.mjs frames` 以 Chrome 捕捉實景、車輛對照和 168 幀封面素材。再執行 `blender -b --factory-startup -P art-source/cover.py` 合成 24 fps 的 7 秒 WebM。低畫質或減少動態使用同場景的 cover.jpg。
