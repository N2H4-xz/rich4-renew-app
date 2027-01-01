// Index local containers without writing any extracted files. Only one requested entry is decoded.
const fs = require('node:fs');
const { crc32 } = require('node:zlib');
const { setImmediate: yieldThread } = require('node:timers/promises');
const MAX_ENTRY = 64 * 1024 * 1024;
const MAX_COUNT = 250000;
const extensions = { json:'application/json', png:'image/png', webp:'image/webp', jpg:'image/jpeg', jpeg:'image/jpeg',
  gif:'image/gif', m4a:'audio/mp4', mp3:'audio/mpeg', ogg:'audio/ogg', wav:'audio/wav', bin:'application/octet-stream' };
function safe(name) {
  return name.length <= 1024 && /^(maps|orig|hd|ground|audio)\//.test(name) &&
    Object.hasOwn(extensions, name.split('.').pop().toLowerCase()) &&
    !name.split('/').some(p => !p || /[\\:\0]|[. ]$/.test(p));
}
function add(entries, raw, entry) {
  const name = raw.replace(/^(\.\/)+/, '');
  if (name.includes('__MACOSX/') || name.length > 1300 || !/(^|\/)(maps|orig|hd|ground|audio)\//.test(name)) return;
  if (name.split('/').some(p => !p || /[\\:\0]|[. ]$/.test(p))) return;
  if (entries.has(name)) throw Error('压缩包中有重名文件：' + name);
  entries.set(name, entry);
}

async function zipSource(file, progress) {
  const zip = await require('yauzl').openPromise(file, { autoClose:false });
  const entries = new Map();
  try {
    if (zip.entryCount > MAX_COUNT) throw Error('ZIP 文件数量超出限制');
    let i = 0;
    for await (const e of zip.eachEntry()) {
      if (++i % 1000 === 0) progress(Math.round(i * 100 / zip.entryCount));
      if (e.isEncrypted()) throw Error('暂不支持带密码的 ZIP');
      if (!e.fileName.endsWith('/') && e.uncompressedSize > 0) add(entries, e.fileName, e);
    }
    return { entries, close: () => zip.close(), async read(e) {
      if (e.uncompressedSize > MAX_ENTRY || e.compressedSize > MAX_ENTRY) throw Error('文件过大');
      const stream = await zip.openReadStreamPromise(e);
      const chunks = [];
      let size = 0;
      for await (const data of stream) {
        size += data.length;
        if (size > e.uncompressedSize) throw Error('解压大小异常');
        chunks.push(data);
      }
      const data = Buffer.concat(chunks);
      if (size !== e.uncompressedSize || crc32(data) !== e.crc32) throw Error('ZIP 校验失败');
      return data;
    }};
  } catch (err) { zip.close(); throw err; }
}

async function tarSource(file, progress) {
  const { Header, Pax } = require('tar');
  const handle = await fs.promises.open(file, 'r');
  const entries = new Map();
  try {
    const size = (await handle.stat()).size, block = Buffer.alloc(512);
    let pos = 0, count = 0, ex, globalEx;
    while (pos < size) {
      if (++count > MAX_COUNT) throw Error('TAR 文件数量超出限制');
      if (count % 256 === 0) { progress(Math.floor(100 * pos / size)); await yieldThread(); }
      if (fs.readSync(handle.fd, block, 0, 512, pos) !== 512) throw Error('TAR 文件不完整');
      const h = new Header(block, 0, ex, globalEx);
      if (h.nullBlock) break;
      if (!h.cksumValid || !Number.isSafeInteger(h.size) || h.size < 0 || pos + 512 + h.size > size) throw Error('TAR 文件不完整或校验失败');
      const dataAt = pos + 512;
      pos = dataAt + Math.ceil(h.size / 512) * 512;
      if (['ExtendedHeader','OldExtendedHeader','GlobalExtendedHeader','NextFileHasLongPath','OldGnuLongPath'].includes(h.type)) {
        if (h.size > 1024 * 1024) throw Error('TAR 扩展头过大');
        const data = Buffer.alloc(h.size);
        if (fs.readSync(handle.fd, data, 0, h.size, dataAt) !== h.size) throw Error('TAR 扩展头不完整');
        if (h.type === 'GlobalExtendedHeader') globalEx = Pax.parse(data.toString(), globalEx, true);
        else if (h.type.endsWith('LongPath')) ex = { ...ex, path:data.toString().split('\0')[0] };
        else ex = Pax.parse(data.toString(), ex);
        continue;
      }
      ex = undefined;
      if (['File','OldFile','ContiguousFile'].includes(h.type) && h.size) add(entries, h.path, { pos:dataAt, size:h.size });
    }
    return { entries, close: () => handle.close(), async read(entry) {
      if (entry.size > MAX_ENTRY) throw Error('文件过大');
      const data = Buffer.allocUnsafe(entry.size);
      let n = 0;
      while (n < data.length) {
        const { bytesRead } = await handle.read(data, n, data.length - n, entry.pos + n);
        if (!bytesRead) throw Error('TAR 内容已变化，请重新选择');
        n += bytesRead;
      }
      return data;
    }};
  } catch (err) { await handle.close(); throw err; }
}

async function archive(file, progress = () => {}) {
  const zip = /\.zip$/i.test(file);
  if (!zip && !/\.tar$/i.test(file)) throw Error('请选择 .tar 或 .zip 文件');
  const source = await (zip ? zipSource : tarSource)(file, progress);
  const { entries } = source;
  const marker = /(^|\/)(maps\/maps\.json|orig\/manifest\.json|hd\/manifest-hd\.json|audio\/manifest\.json|ground\/index\.json)$/;
  const roots = new Map();
  for (const key of entries.keys()) {
    const m = marker.exec(key);
    if (!m) continue;
    const prefix = key.slice(0, -m[2].length);
    roots.set(prefix, (roots.get(prefix) || 0) + 1);
  }
  const prefix = [...roots.keys()].sort((a,b) => roots.get(b) - roots.get(a))[0] || '';
  return { path:file, close:source.close, has: name => safe(name) && entries.has(prefix + name),
    async read(name) {
      const e = safe(name) && entries.get(prefix + name);
      if (!e) throw Error('缺少 ' + name);
      return source.read(e);
    },
    async response(name) {
      try {
        const data = await this.read(name);
        return new Response(data, { headers: { 'Content-Type':extensions[name.split('.').pop().toLowerCase()], 'X-Content-Type-Options':'nosniff' } });
      } catch (err) { console.warn('无法读取素材', name, err.message); return new Response('', {status: 422}); }
    }
  };
}
module.exports = { archive, safe };
