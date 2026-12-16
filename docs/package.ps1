$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
[System.IO.Compression.ZipFile]::CreateFromDirectory("$pwd/dist","$pwd/Corner-Rush.zip")
$m=[System.IO.Compression.ZipFile]::Open("$pwd/Corner-Rush-Blender.zip",'Create')
function Add-RushEntry([string]$path){
 [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($m,"$pwd/$path",$path)|Out-Null
}
try{
foreach($kind in 'tracks','vehicles'){
 foreach($dir in Get-ChildItem "dist/assets/$kind" -Directory){
  $id=$dir.Name
  Add-RushEntry "art-source/$kind/$id/blender/$id.blend"
  foreach($a in Get-ChildItem $dir.FullName -File){ Add-RushEntry ("public/assets/$kind/$id/"+$a.Name) }
  if($kind -eq 'vehicles'){ Add-RushEntry "art-source/$kind/$id/view.jpg" }
 }
}
foreach($f in 'art-source/build.py','art-source/fleet.py','art-source/rush.py','art-source/dodgem.py','art-source/parking.py','art-source/scenery.py','art-source/districts.py','src/game/tracks/zones.json','art-source/routes.mjs','art-source/courses.py','art-source/cover.py','docs/assets.md','public/assets/shared/asphalt_02.jpg','art-source/vehicles/vehicle-01/body.glb','src/game/tracks/catalog.json'){Add-RushEntry $f}
foreach($a in Get-ChildItem src/game/vehicles/*.json){Add-RushEntry ("src/game/vehicles/"+$a.Name)}
}finally{$m.Dispose()}
foreach($f in Get-ChildItem Corner-Rush*.zip){
 $z=[System.IO.Compression.ZipFile]::OpenRead($f.FullName)
 try{
  Write-Output ($f.Name+' '+$z.Entries.Count+' files, '+[math]::Round($f.Length/1MB,1)+' MiB')
  if($z.Entries.FullName -match 'shibuya|tokyo|plateau|coast'){throw 'Legacy assets'}
  if(!($z.Entries.FullName -match 'dodgem.glb')){throw 'Missing dodgem'}
 }finally{$z.Dispose()}
}