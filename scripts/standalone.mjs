import { readFile, writeFile } from 'node:fs/promises';
const base = new URL('../dist/', import.meta.url);
let html = await readFile(new URL('index.html',base),'utf8');
for (const match of html.matchAll(/<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>/g)) {
  const js = await readFile(new URL(match[1],base),'utf8');
  html = html.replace(match[0],()=>'<script type="module">'+js.replace(/<\/script/gi,'<\\/script')+'</script>');
}
for (const match of html.matchAll(/<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g)) {
  const css = await readFile(new URL(match[1],base),'utf8'); html=html.replace(match[0],()=>'<style>'+css+'</style>');
}
await writeFile(new URL('demo.html',base),html);
