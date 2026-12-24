# 自动扫描 assets/photos/<albumId>/ 下的图片并更新 assets/photos/albums.json
# 会保留 albums.json 中已有的相册名称、照片中文标题(title)与背面手记(note)
$ErrorActionPreference = "Stop"

$photosRoot = Join-Path $PSScriptRoot "assets\photos"
$manifestPath = Join-Path $photosRoot "albums.json"
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
$imgExts = @(".jpg", ".jpeg", ".png", ".webp", ".avif")

# 读取现有配置，保留人工编辑过的标签、标题与手记
$existingAlbums = @{}
$defaultAlbum = "public"
if (Test-Path $manifestPath) {
    $raw = [System.IO.File]::ReadAllText($manifestPath, $utf8NoBom) | ConvertFrom-Json
    if ($raw.defaultAlbum) { $defaultAlbum = $raw.defaultAlbum }
    foreach ($alb in $raw.albums) {
        $existingAlbums[$alb.id] = $alb
    }
}

$presetMeta = @{
    "public"  = @{ label = "🌟 通用精选相册"; description = "不带 ?album= 参数时向所有人展示的公开精选照片（留空则默认仅展示 8 张墨尔本明信片）" }
    "friends" = @{ label = "👯 朋友相册"; description = "分享链接附带 ?album=friends 时向朋友们展示的照片库" }
    "family"  = @{ label = "🏡 家人相册"; description = "分享链接附带 ?album=family 时向家人展示的照片库" }
    "bestie"  = @{ label = "💌 挚友专属相册"; description = "分享链接附带 ?album=bestie 时向最亲近好友展示的照片库" }
}

$friendlyTitles = @(
    "墨尔本盛夏留影", "南半球圣诞瞬间", "雅拉河畔好时光", "圣诞树下的记忆",
    "盛夏晚风与你", "墨城光影日记", "南十字星夜纪念", "十二月的暖阳"
)

function Get-FriendlyTitle([string]$BaseName, [int]$Idx) {
    $clean = $BaseName.Trim()
    $isAuto = (-not $clean) -or
        ($clean -match '^(img|dsc|dscn|pxl|mvimg|mmexport|wechat|wx_camera|screenshot|screen_shot|photo|pic|media|image|capture|snap|微信图片|新建图片|未命名|屏幕截图)[_\-\s\da-f]*$') -or
        ($clean -match '^[\d_\-\s]+$') -or
        ($clean -match '^[0-9a-f]{12,}$') -or
        ($clean -match '^\d{4}[-_]\d{2}[-_]\d{2}')
    if ($isAuto) {
        $t = $friendlyTitles[($Idx - 1) % $friendlyTitles.Count]
        if ($Idx -le $friendlyTitles.Count) { return $t }
        return "$t #$Idx"
    }
    return ($clean -replace '[_-]+', ' ').Trim()
}

# 收集所有相册 ID（预设顺序优先 + 新增子文件夹）
$orderedIds = New-Object System.Collections.Generic.List[string]
foreach ($k in @("public", "friends", "family", "bestie")) {
    $dir = Join-Path $photosRoot $k
    if (-not (Test-Path $dir)) { New-Item -ItemType Directory -Force -Path $dir | Out-Null }
    $orderedIds.Add($k)
}
Get-ChildItem -Path $photosRoot -Directory | Sort-Object Name | ForEach-Object {
    if (-not $orderedIds.Contains($_.Name)) {
        $orderedIds.Add($_.Name)
    }
}

$resultAlbums = @()
foreach ($id in $orderedIds) {
    $dir = Join-Path $photosRoot $id
    $prev = $existingAlbums[$id]
    $prevPhotoMap = @{}
    if ($prev -and $prev.photos) {
        foreach ($p in $prev.photos) {
            $prevPhotoMap[$p.src] = $p
        }
    }

    $label = if ($prev -and $prev.label) { $prev.label } elseif ($presetMeta.ContainsKey($id)) { $presetMeta[$id].label } else { "📸 $id 相册" }
    $desc  = if ($prev -and $prev.description) { $prev.description } elseif ($presetMeta.ContainsKey($id)) { $presetMeta[$id].description } else { "分享链接附带 ?album=$id 时展示的专属照片库" }

    $photos = @()
    $seq = 0
    if (Test-Path $dir) {
        $files = Get-ChildItem -Path $dir -File | Where-Object { $imgExts -contains $_.Extension.ToLowerInvariant() } | Sort-Object Name
        foreach ($f in $files) {
            $seq++
            $relSrc = "assets/photos/$id/$($f.Name)"
            $old = $prevPhotoMap[$relSrc]
            $dateStr = $f.LastWriteTime.ToString("dd MMM yyyy", [System.Globalization.CultureInfo]::InvariantCulture).ToUpper()
            $photos += [ordered]@{
                src   = $relSrc
                title = if ($old -and $old.title) { $old.title } else { Get-FriendlyTitle $f.BaseName $seq }
                date  = if ($old -and $old.date)  { $old.date }  else { $dateStr }
                note  = if ($old -and $old.note)  { $old.note }  else { "把这份珍贵的墨尔本盛夏回忆挂在圣诞树上，愿圣诞快乐！" }
            }
        }
    }

    $resultAlbums += [ordered]@{
        id          = $id
        label       = $label
        description = $desc
        photos      = $photos
    }
    Write-Output ("Album [$id] ($label): $($photos.Count) photo(s)")
}

$manifest = [ordered]@{
    version      = 1
    defaultAlbum = $defaultAlbum
    albums       = $resultAlbums
}

$json = $manifest | ConvertTo-Json -Depth 6
[System.IO.File]::WriteAllText($manifestPath, $json, $utf8NoBom)
Write-Output "Synced manifest -> $manifestPath"
