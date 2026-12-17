'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {createAlbum}=require('../lib/tab-photos-rules.cjs');

test('foto: vale solo per la pagina che mostra (l’ancora dopo # non conta)',()=>{
  const a=createAlbum();
  a.store(1,'https://a.it/x','foto',5);
  assert.deepEqual(a.get(1,'https://a.it/x#due'),{image:'foto',url:'https://a.it/x',at:5});
  assert.equal(a.get(1,'https://a.it/y'),null);
  assert.equal(a.get(2,'https://a.it/x'),null);
});
test('foto: una per scheda, le più vecchie escono, le schede chiuse spariscono',()=>{
  const a=createAlbum(2);
  a.store(1,'u','uno');a.store(2,'u','due');a.store(1,'u','uno bis');a.store(3,'u','tre');
  assert.equal(a.size,2);assert.equal(a.get(2,'u'),null);assert.equal(a.get(1,'u').image,'uno bis');
  a.store(4,'u','quattro',0,new Set([1,4]));
  assert.equal(a.size,2);assert.equal(a.get(3,'u'),null);
  a.forget(1);assert.equal(a.get(1,'u'),null);
  a.clear();assert.equal(a.size,0);
});
