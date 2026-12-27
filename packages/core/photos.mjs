// Commons renders fixed steps only (…, 500, 960, 1280): any other width is rounded up to the next one.
export const photoSmall=500
export const photoLarge=960
export function photoAt(url,width){
  return /^https:\/\/commons\.wikimedia\.org\/wiki\/Special:FilePath\/[^?#]+(\?width=\d+)?$/.test(url)?url.split('?')[0]+'?width='+width:url
}
