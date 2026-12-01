// Downloads course packages through the Moodle mobile web-service token.
// Usage: node scripts/download.js <token>
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..');
const RAW = path.join(ROOT, 'raw');
const BASE = 'https://openstudies.vdu.lt/webservice/pluginfile.php';
const token = process.argv[2] || process.env.MOODLE_TOKEN;
if (!token) {
  console.error('token required');
  process.exit(1);
}

// [target name, pluginfile path after /pluginfile.php/]
const FILES = [
  ['01-malonu-susipazinti.h5p', '29157/mod_h5pactivity/package/0/1.%20Malonu%20susipa%C5%BEinti%21%2004-26.h5p'],
  ['02-mano-seima.h5p', '28502/mod_h5pactivity/package/0/2%20skyrius%20-%20Mano%20s%CC%8Ceima.h5p'],
  ['02-kryziazodis.h5p', '28501/mod_h5pactivity/package/0/2%20skyriaus%20%28Mano%20s%CC%8Ceima%29%20kryz%CC%8Ciaz%CC%8Codis.h5p'],
  ['03-skanaus.h5p', '29156/mod_h5pactivity/package/0/3.%20Skanaus%21%200427.h5p'],
  ['03-flashcards.h5p', '29160/mod_h5pactivity/package/0/3-2.%20%D0%97%D0%B0%D0%B2%D0%B4%D0%B0%D0%BD%D0%BD%D1%8F.%20%D0%9D%D0%B0%D0%BF%D0%B8%D1%88%D0%B8%2C%20%D1%89%D0%BE%20%D0%BD%D0%B0%D0%BC%D0%B0%D0%BB%D1%8C%D0%BE%D0%B2%D0%B0%D0%BD%D0%BE%20%D0%BD%D0%B0%20%D0%B7%D0%BE%D0%B1%D1%80%D0%B0%D0%B6%D0%B5%D0%BD%D0%BD%D1%96..h5p'],
  ['03-kryziazodis.h5p', '29161/mod_h5pactivity/package/0/3-2.%20%D0%97%D0%B0%D0%B2%D0%B4%D0%B0%D0%BD%D0%BD%D1%8F.%20%D0%A0%D0%BE%D0%B7%D0%B3%D0%B0%D0%B4%D0%B0%D0%B9%D1%82%D0%B5%20%D0%BA%D1%80%D0%BE%D1%81%D0%B2%D0%BE%D1%80%D0%B4.%20%28kry%C5%BEia%C5%BEodis%29.h5p'],
  ['04-kur-susitinkame.h5p', '27823/mod_h5pactivity/package/0/4%20skyrius%20-%20Kur%20susitinkame.h5p'],
  ['05-koks-jaukus-butas.h5p', '32903/mod_h5pactivity/package/0/5%20skyrius%20-%20Koks%20jaukus%20butas%21.h5p'],
  ['05-find-the-words.h5p', '30225/mod_h5pactivity/package/0/5%20skyrius%20-%20find%20the%20words%20uz%CC%8Cduotis.h5p'],
  ['06-puikiai-atrodai.h5p', '29337/mod_h5pactivity/package/0/6.%20Puikiai%20atrodai%21.h5p'],
  ['06-find-the-words.h5p', '30228/mod_h5pactivity/package/0/6-2%20%D0%97%D0%B0%D0%B2%D0%B4%D0%B0%D0%BD%D0%BD%D1%8F.%20%D0%97%D0%BD%D0%B0%D0%B9%D0%B4%D1%96%D1%82%D1%8C%20%D1%81%D0%BB%D0%BE%D0%B2%D0%B0%2C%20%D0%BF%D0%BE%D0%B2%2739%3B%D1%8F%D0%B7%D0%B0%D0%BD%D1%96%20%D0%B7%20%D0%BE%D0%B4%D1%8F%D0%B3%D0%BE%D0%BC..h5p'],
  ['07-gydytojau.h5p', '29154/mod_h5pactivity/package/0/7%20skyrius%20-%20Gydytojau%21.h5p'],
  ['08-gal-galite-padeti.h5p', '29155/mod_h5pactivity/package/0/8%20skyrius%20-%20Gal%20galite%20pade%CC%87ti.h5p'],
  ['09-mano-diena.h5p', '30175/mod_h5pactivity/package/0/9%20skyrius%20-%20Mano%20diena.h5p'],
  ['10-mano-laisvalaikis.h5p', '29321/mod_h5pactivity/package/0/10%20skyrius%20-%20Mano%20laisvalaikis.h5p'],

  ['zodynas-01.pdf', '32260/mod_resource/content/1/1%20skyriaus%20z%CC%8Codynas.pdf'],
  ['zodynas-02.pdf', '32261/mod_resource/content/1/2%20skyriaus%20z%CC%8Codynas.pdf'],
  ['zodynas-03.pdf', '32262/mod_resource/content/1/3%20skyriaus%20z%CC%8Codynas.pdf'],
  ['zodynas-04.pdf', '32263/mod_resource/content/1/4%20skyriaus%20z%CC%8Codynas.pdf'],
  ['zodynas-05.pdf', '32264/mod_resource/content/1/5%20skyriaus%20z%CC%8Codynas.pdf'],
  ['zodynas-06.pdf', '32265/mod_resource/content/1/6%20skyriaus%20z%CC%8Codynas.pdf'],
  ['zodynas-07.pdf', '32266/mod_resource/content/1/7%20skyriaus%20z%CC%8Codynas.pdf'],
  ['zodynas-08.pdf', '32267/mod_resource/content/1/8%20skyriaus%20z%CC%8Codynas.pdf'],
  ['zodynas-09.pdf', '32269/mod_resource/content/1/9%20skyriaus%20z%CC%8Codynas.pdf'],
  ['zodynas-10.pdf', '32270/mod_resource/content/1/10%20skyriaus%20z%CC%8Codynas.pdf'],
  ['zodynas-bendras.pdf', '30237/mod_resource/content/1/Lietuviu%CC%A8-ukrainiec%CC%8Ciu%CC%A8%20z%CC%8Codynas.pdf'],
  ['gramatika.pdf', '29316/mod_resource/content/1/%D0%A2%D0%B0%D0%B1%D0%BB%D0%B8%D1%86%D1%96%20%D0%B3%D1%80%D0%B0%D0%BC%D0%B0%D1%82%D0%B8%D0%BA%D0%B8%20%D1%96%20%D0%BA%D0%BE%D1%80%D0%B8.pdf'],
  ['ms-lt-klaviatura.pdf', '30935/mod_resource/content/1/%D0%92%D1%81%D1%82%D0%B0%D0%BD%D0%BE%D0%B2%D0%BB%D0%B5%D0%BD%D0%BD%D1%8F%20%D0%BB%D0%B8%D1%82%D0%BE%D0%B2%D1%81%D1%8C%D0%BA%D0%BE%D1%97%CC%88%20%D0%BC%D0%BE%D0%B2%D0%B8%20%D0%B2%20%D0%BE%D0%BF%D0%B5%D1%80%D0%B0%D1%86%D1%96%D0%B8%CC%86%D0%BD%D1%96%D0%B8%CC%86%20%D1%81%D0%B8%D1%81%D1%82%D0%B5%D0%BC%D1%96%20Microsoft.pdf'],
];

(async () => {
  const manifest = [];
  for (const [name, p] of FILES) {
    const url = `${BASE}/${p}?token=${token}`;
    const target = path.join(RAW, name);
    process.stdout.write(`${name} ... `);
    try {
      const res = await fetch(url, { redirect: 'follow' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const buf = Buffer.from(await res.arrayBuffer());
      fs.writeFileSync(target, buf);
      const sha = crypto.createHash('sha256').update(buf).digest('hex');
      manifest.push({ name, bytes: buf.length, sha256: sha, source: p.split('/').slice(0, 2).join('/') });
      console.log(`${(buf.length / 1048576).toFixed(1)} MB`);
    } catch (e) {
      console.log(`FAILED: ${e.message}`);
      manifest.push({ name, error: e.message });
    }
  }
  fs.writeFileSync(path.join(ROOT, 'manifest.json'), JSON.stringify({ downloadedAt: new Date().toISOString(), files: manifest }, null, 2));
  console.log('done');
})();
