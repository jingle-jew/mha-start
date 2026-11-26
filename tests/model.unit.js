import assert from 'node:assert/strict';
import {test} from 'node:test';
import {cleanState,defaults,moveItem,safeUrl,WIDGETS} from '../site/src/core/model.js';
import {arrange,assignLayout,overlaps} from '../site/src/core/layout.js';
import {contrast,dominantColor,readableAccent} from '../site/src/core/images.js';

test('validation drops dangerous links and excludes unknown credentials',()=>{
  for(const value of ['javascript:alert(1)','data:text/html,a','//example.com','https://a:b@example.com','file:///tmp/a']) assert.equal(safeUrl(value),'');
  const state=defaults();
  state.favorites.push({id:'bad',name:'Bad',url:'javascript:1'});
  state.widgets.push({id:'gh',type:'github',config:{owner:'octocat',token:'secret',repos:['octocat/Hello-World','octocat/..','https://example.org/a']}});
  state.appearance.accent='url(javascript:1)';
  const data=cleanState(state);
  assert.equal(data.favorites.length,8);
  assert.equal(data.appearance.accent,'');
  assert.deepEqual(data.widgets.at(-1).config.repos,['octocat/Hello-World']);
  assert.ok(!('token' in data.widgets.at(-1).config));
});
test('layout resolves collisions and leaves other breakpoints intact',()=>{
  const widgets=defaults().widgets;
  const mobile=JSON.stringify(widgets.map(w=>w.layouts[4]));
  assignLayout(widgets,12,widgets[0].id,{x:4,y:0,w:8,h:3});
  const result=Object.values(arrange(widgets,12));
  assert.deepEqual(result[0],{x:4,y:0,w:8,h:3});
  for(let a=0;a<result.length;a++) for(let b=a+1;b<result.length;b++) assert.ok(!overlaps(result[a],result[b]));
  assert.equal(JSON.stringify(widgets.map(w=>w.layouts[4])),mobile);
});
test('automatic new widgets fit all supported widths',()=>{
  const types=Object.keys(WIDGETS);
  const widgets=Array.from({length:40},(_,i)=>({id:'w'+i,type:types[i%types.length],layouts:{}}));
  for(const cols of [4,8,12]) {
    const placed=Object.values(arrange(widgets,cols));
    assert.equal(placed.length,40);
    assert.ok(placed.every(r=>r.x>=0&&r.x+r.w<=cols&&r.y>=0));
    for(let a=0;a<placed.length;a++) for(let b=a+1;b<placed.length;b++) assert.ok(!overlaps(placed[a],placed[b]));
  }
});
test('dominant color ignores transparent pixels and adjusts accent contrast',()=>{
  assert.equal(dominantColor(new Uint8ClampedArray([30,90,120,255,31,91,121,255,250,250,250,0])),'#1f5b79');
  for(const [base,dark] of [['#f6f8ff',false],['#18293c',true]]) assert.ok(contrast(readableAccent('#878787',base,dark),base)>=4.5);
});
test('item sorting uses stable ids',()=>{
  const values=['a','b','c'].map(id=>({id}));
  moveItem(values,'c','a');
  assert.deepEqual(values.map(v=>v.id),['c','a','b']);
  moveItem(values,'c');
  assert.deepEqual(values.map(v=>v.id),['a','b','c']);
});
