package assets

import "embed"

//go:embed all:web/dist
var Dist embed.FS
