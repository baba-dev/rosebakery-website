// Splits on whitespace only, so Arabic words are never broken into letters.
export function splitWords(text:string):string[]{return text.split(/\s+/u).filter(Boolean)}
