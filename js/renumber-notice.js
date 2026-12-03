// 歌曲改編號的通知：試算表裡的 901–1019 改成 501–619，畫面上寫成「900 以上 → 500-620」：
// 沒看過就在開網站時跳出（不管從哪個網址打開），按「知道了」、✕ 或 Esc 關閉，
// 關閉後在 localStorage 記住看過了，之後不再顯示。點遮罩不會關閉。
import { focus_search_on_list } from './list.js';
export const RENUMBER_NOTICE_KEY = 'renumber_notice_seen';

function has_seen() {
  try {
    return !!localStorage.getItem(RENUMBER_NOTICE_KEY);
  } catch (e) {
    return false;
  }
}

function mark_seen() {
  try {
    localStorage.setItem(RENUMBER_NOTICE_KEY, '1');
  } catch (e) {
    // 存不了（例如被瀏覽器封鎖）就算了，下次再顯示一次
  }
}

export function setup_renumber_notice() {
  var dialog = document.querySelector('#renumber-notice');
  if(!dialog)
    return;
  // 看過了就整個拿掉，不留在頁面上（也不會和譜面的「關閉」按鈕撞名）
  if(has_seen()){
    dialog.remove();
    return;
  }
  dialog.querySelector('.notice-ok').addEventListener('click', ()=>dialog.close());
  dialog.querySelector('.notice-close').addEventListener('click', ()=>dialog.close());
  // Esc 由 <dialog> 自己處理（cancel → close）；不讓其他模組的 Esc 處理（譜面、選單）也收到這一下
  function stop_escape(event){
    if(event.key == 'Escape')
      event.stopImmediatePropagation();
  }
  window.addEventListener('keydown', stop_escape, true);
  dialog.addEventListener('close', ()=>{
    window.removeEventListener('keydown', stop_escape, true);
    mark_seen();
    dialog.remove();
    // 通知開著時後面是 inert，打開時給搜尋框的焦點沒效；關掉後焦點沒落在別處，且是列表畫面，就交給搜尋框
    if(!document.activeElement || document.activeElement == document.body)
      focus_search_on_list();
  });
  // 焦點放在視窗本身（tabindex=-1），不會一打開就在按鈕上畫出焦點框；Esc 一樣有效
  dialog.showModal();
  dialog.focus();
}
