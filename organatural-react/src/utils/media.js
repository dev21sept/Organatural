const VIDEO_EXT = /\.(mp4|webm|mov|m4v)(\?.*)?$/i;

export function isVideoUrl(url) {
  return typeof url === 'string' && VIDEO_EXT.test(url);
}
