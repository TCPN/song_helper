// 進入點：載入資料、註冊事件。index.html 以 <script type="module"> 載入這支。
import { state } from './state.js';
import { loadData, renderWithCachedData } from './data.js';
import { exec_hash } from './route.js';
import { setup_list } from './list.js';
import { setup_score_controls, redraw_score } from './score.js';
import { setup_song_id_input } from './song-id-input.js';
import { setup_popups } from './popups.js';
import { setup_editor_menu } from './editor-links.js';
import { setup_score_view } from './score-view.js';
import { setup_score_pages } from './score-pages.js';
import { setup_layout_panel } from './layout-panel.js';
import { setup_toolbar_layout } from './toolbar.js';
import { setup_lyrics_view } from './lyrics-view.js';
import { save_scroll, restore_scroll } from './dom.js';
import { setup_renumber_notice } from './renumber-notice.js';

state.originalTitle = document.title;

setup_list();
setup_score_controls();
setup_song_id_input();
setup_editor_menu();
setup_score_view();
setup_score_pages();
setup_layout_panel({ rerender: redraw_score });
setup_toolbar_layout();
setup_popups();
setup_lyrics_view();
setup_renumber_notice();
window.addEventListener('hashchange', exec_hash);
window.addEventListener('beforeprint', ()=>{save_scroll('html')});
window.addEventListener('afterprint', ()=>{restore_scroll('html')});

// 放在最後：事件監聽都註冊好之後才用快取渲染（見 #2），再向試算表查詢最新資料
renderWithCachedData();
loadData();
