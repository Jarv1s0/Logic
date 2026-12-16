/**
 * 微博单一运行入口：官方主版与轻享版，由本仓库维护。
 * 不注入设置入口、不加载远程代码；轻享版极简页面仅保存独立本地偏好，未知结构保持原样。
 */
const BUSINESS_ROUTES = Object.freeze({
  '/2/!/client/light_skin': 'lightSkin',
  '/2/checkin/popup': 'taskDisplay',
  '/2/checkin/info': 'taskDisplay',
  '/2/checkin/list': 'taskDisplay',
  '/2/checkin/stream': 'taskDisplay',
  '/2/like/set_like': 'like',
  '/2/direct_messages/user_list': 'dmList',
  '/2/direct_messages/ai_may_be_ask_show': 'aiPrompt',
  '/2/direct_messages/ai_may_be_ask_generate': 'aiPrompt',
  '/2/statuses/container_timeline_hot': 'home',
  '/2/statuses/container_positive': 'home',
  '/2/guest/container_timeline_hot': 'home',
  '/2/statuses/container_timeline_unread': 'home',
  '/2/statuses/container_timeline': 'home',
  '/2/live/media_homelist': 'live',
  '/2/remind/hometab_dot': 'avatar',
  '/2/remind/unread_count': 'unread',
  '/2/messageflow/notice': 'notice',
  '/2/statuses/container_detail': 'detailPage',
  '/2/video/comment_half_screen': 'halfComment',
  '/2/statuses/container_detail_comment': 'detail',
  '/2/statuses/container_detail_forward': 'detail',
  '/2/comments/build_comments': 'detail',
  '/2/search/finder': 'discovery',
  '/2/search/container_timeline': 'discovery',
  '/2/search/container_discover': 'discovery',
  '/2/!/was/finder/searchbarchange': 'search',
  '/2/!/mi/api/sap': 'searchEgg',
  '/2/cardlist': 'search',
  '/2/flowpage': 'search',
  '/2/searchall': 'searchResults',
  '/2/profile/me': 'profile',
  '/2/profile/container_timeline': 'profile',
  '/2/video/flow_stream': 'video',
  '/2/video/flow_stream_cache': 'video',
  '/2/push/daily': 'adConfig',
  '/2/push/active': 'activeAdConfig',
  '/2/push/info': 'adConfig',
  '/2/guest/push_active': 'guestAdConfig',
  '/2/groups/allgroups/v2': 'groups',
  '/2/client/get_grayfeature': 'homeSuperTopic',
  '/2/client/abserver_list': 'refresh',
  '/2/checkin/show': 'checkin',
  '/2/video/remind_info': 'reminder',
  '/2/video/home_channels': 'videoChannels'
});
const BOOT_ROUTES = Object.freeze({
  'bootpreload.uve.weibo.com/v2/ad/preload': 'boot',
  'bootrealtime.uve.weibo.com/v3/ad/realtime': 'boot',
  'wbapp.uve.weibo.com/wbapplua/wbpullad.lua': 'boot',
  'wbapp.uve.weibo.com/preload/get_ad': 'boot',
  'sdkapp.uve.weibo.com/interface/sdk/sdkad.php': 'sdkBoot'
});
// 独立于 mainConfig；仅此 15 项可由客户端原生极简页面写入。
const LITE_SETTINGS_KEY = 'Logic.Weibo.LiteSimple.v1';
const LITE_DEFAULTS = Object.freeze({
  '1': 1, '32': 1, '5': 1, '29': 1, '8': 0, '2': 1, '28': 0, '6': 1,
  '7': 1, '33': 1, '3': 1, '9': 1, '36': 1, '35': 1, '25': 0
});
const LITE_ACTIONS = Object.freeze(['open_app', 'get_searching_info', 'search_topic',
  'get_coopen_ads', 'trends', 'user_center', 'simple', 'simple_setting', 'discover_all',
  'appicon', 'iconstyle', 'icon', 'skin']);
const ME_CARD_PROMOTIONS = new Set([
  '100505_-_ewbshopping1', '100505_-_diamond', '100505_-_renwu', '100505_-_jingran2026',
  '100505_-_aibanliao', '100505_-_newlvzhou2', '100505_-_mianliuliang', '100505_-_worldcup'
]);
const PROMOTION_REMINDER_KEYS = [
  'jieqian', 'jieqian1', 'jieqian2', 'jieqian3', 'licai', 'licai1', 'licai2', 'licai3',
  'jinrong1', 'jinrong2', 'jinrong3', 'xinyongka1', 'xinyongka2', 'xinyongka3',
  'fafacredit', 'fenqi', 'creditcard', 'RedPackets', 'productcenter_dot',
  'card_privilegeone', 'card_privilegetwo', 'card_background'
];
const PROMOTION_FLOAT_TYPES = new Set([
  'ad_launch', 'ad', 'ad_red_packet', 'ad_vision_float_home', 'ad_vision_float',
  'red_pocket', 'find_red_packet', 'ug_high_priority', 'wb_custom_recommend'
]);

// 仅在私信会话列表里识别官方通知夹；不按消息正文或群名匹配。
const PROMOTION_DM_IDS = new Set([
  '1642909335', '2715025067', '5136362277', '5743923782', '6571964646', '7892270010',
  '4771252927990411', '4773091677573953', '4773092491265397', '4891891982403966', '5032082252763255'
]);
const PROMOTION_DM_LABELS = new Set([
  '钱包通知', '活动通知', '微博小秘书', '微博会员小秘书', '微博钱包', '微博红包',
  '微博会员', '微博任务', '创作者小助手', '热搜简报', '上新通知', '种草小星星', '超话小秘书'
]);

(function () {
  const config = {
    homeAutoRefresh: true, hideHomeTabAvatar: true, hideHomeTabRedDot: true,
    hideMessageTabNumber: true, hideFeedAiButton: true, hidePlaybackCompletionActions: true
  };
  try {
    const stored = JSON.parse($persistentStore.read('mainConfig'));
    if (isObject(stored)) for (const key of Object.keys(config)) {
      if (typeof stored[key] === 'boolean' || (key === 'homeAutoRefresh' && stored[key] === null)) config[key] = stored[key];
    }
  } catch (_) {}
  // 旧配置只作兼容回退；插件参数逐项覆盖，不写入共享 mainConfig。
  const args = parseArguments(typeof $argument === 'undefined' ? null : $argument);
  const simpleMode = booleanArgument(args.simpleMode);
  config.simpleMode = simpleMode ?? true;
  if (simpleMode !== undefined) for (const key of ['hideHomeTabAvatar', 'hideHomeTabRedDot',
    'hideMessageTabNumber', 'hideFeedAiButton', 'hidePlaybackCompletionActions']) config[key] = simpleMode;
  const autoRefresh = booleanArgument(args.homeAutoRefresh);
  if (autoRefresh !== undefined) config.homeAutoRefresh = autoRefresh;
  const route = resolveRoute($request.url);
  if (typeof $response === 'undefined') {
    if (route === 'aiPreload' && config.hideFeedAiButton) {
      finishLocal(200, { status: 200, msg: 'success', data: {} });
    } else if (route === 'lite' && queryValue($request.url, 'a') === 'simple_setting') {
      // 只在确实保存后返回成功，失败也不将写入发给服务端。
      const result = saveLiteSettings({ retcode: -1, info: '本地设置未保存', data: [] }, readLiteSettings());
      finishLocal(result.retcode === 0 ? 200 : 503, result);
    } else $done({});
    return;
  }
  const original = $response.body;
  let body = original;
  const isDiscovery = route === 'discovery';
  const isDetail = route === 'detail' || route === 'detailPage';
  const isSearch = route === 'search' || route === 'searchResults';
  try {
    if (route && typeof body === 'string') {
      // SDK 只接受完整 JSON 或完整 JSON 后的 OK 标记；不搜索任意花括号截取。
      let json = body, prefix = '', suffix = '';
      if (route === 'sdkBoot') {
        const wrapped = /^(\s*)(\{[\s\S]*\})(\s*OK\s*)$/.exec(body);
        if (wrapped) { prefix = wrapped[1]; json = wrapped[2]; suffix = wrapped[3]; }
      }
      const data = JSON.parse(json);
      if (isObject(data)) {
        const before = JSON.stringify(data);
        const result = processResponse(data) || data;
        const after = JSON.stringify(result);
        if (after !== before) body = prefix + after + suffix;
      }
    }
  } catch (_) {
    // 只在处理完整成功后替换正文，异常时不返回半处理结果。
  }
  $done({ body });

  function finishLocal(status, data) {
    $done({ response: { status, headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify(data) } });
  }
  function isObject(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
  }
  function booleanArgument(value) {
    if (typeof value === 'boolean') return value;
    if (value === 1 || value === 0) return value === 1;
    if (typeof value !== 'string') return undefined;
    const normalized = value.trim().toLowerCase();
    if (normalized === 'true' || normalized === '1') return true;
    if (normalized === 'false' || normalized === '0') return false;
    return undefined;
  }
  function parseArguments(raw) {
    if (isObject(raw)) return raw;
    if (typeof raw !== 'string') return {};
    const text = raw.trim();
    if (text.startsWith('{')) {
      try {
        const parsed = JSON.parse(text);
        return isObject(parsed) ? parsed : {};
      } catch (_) { return {}; }
    }
    const parsed = Object.create(null);
    for (const pair of text.split('&')) {
      const equals = pair.indexOf('=');
      if (equals < 1) continue;
      try {
        const key = decodeURIComponent(pair.slice(0, equals));
        if (key === 'simpleMode' || key === 'homeAutoRefresh') {
          parsed[key] = decodeURIComponent(pair.slice(equals + 1).replace(/\+/g, ' '));
        }
      } catch (_) { /* 单个损坏参数不影响其余参数。 */ }
    }
    return parsed;
  }
  function resolveRoute(url) {
    const match = /^https?:\/\/([^/?#]+)(\/[^?#]*)?(?:[?#]|$)/i.exec(url);
    if (!match) return null;
    const host = match[1].toLowerCase(), path = (match[2] || '/').toLowerCase();
    if (/^m?api\.weibo\.c(?:n|om)$/.test(host)) {
      return BUSINESS_ROUTES[path] || null;
    }
    if (/^weibointl\.api\.weibo\.c(?:n|om)$/.test(host) && path === '/portal.php') {
      if (LITE_ACTIONS.includes(queryValue(url, 'a'))) return 'lite';
    }
    if (/^new\.vip\.weibo\.c(?:n|om)$/.test(host)) {
      if (path === '/aj/appicon/list') return 'desktopIcons';
      if (path === '/aj/iconstyle/list') return 'iconStyles';
      if (path === '/littleskin/preview') return 'littleSkin';
    }
    if (host === 'dp.im.weibo.cn' && path === '/entrance') return 'dmEntrance';
    if (host === 'ai.s.weibo.com' && path === '/api/chat/pm/preload.json') return 'aiPreload';
    if (host === 'm.weibo.cn' && path === '/c/mecard/cardv3') return 'meCards';
    if (host === 'm.weibo.cn' && path === '/c/checkin/ug/v2/signin/signin') return 'taskCenter';
    if (host === 'bootpreload.uve.weibo.com' && /^\/v\d+\/ad\/preload$/.test(path)) return 'boot';
    return BOOT_ROUTES[host + path] || null;
  }
  function processResponse(data) {
    switch (route) {
      case 'lite': return cleanLite(data);
      case 'lightSkin':
        if (isObject(data.data)) data.data.canUse = 1;
        break;
      case 'littleSkin':
        if (isObject(data.data?.skin_info)) data.data.skin_info.status = 1;
        break;
      case 'desktopIcons': case 'iconStyles':
        if (Array.isArray(data.data?.list)) for (const item of data.data.list) {
          if (!isObject(item)) continue;
          if (route === 'desktopIcons' && Object.hasOwnProperty.call(item, 'cardType')) item.cardType = 2;
          if (route === 'iconStyles') item.have = true;
        }
        break;
      case 'home': case 'discovery': case 'search': case 'searchResults': case 'profile':
      case 'detail': case 'detailPage': case 'video':
        cleanContent(data);
        if (isDetail) cleanDetail(data);
        if (config.hideFeedAiButton && route === 'detailPage') cleanDetailAi(data);
        if (config.hideFeedAiButton && route === 'searchResults') cleanSearchAiMenu(data);
        break;
      case 'searchEgg':
        if (Array.isArray(data.data)) data.data = data.data.filter(entry => {
          const monitor = entry?.promotion?.monitor_url;
          // 实际广告条目即使没有监测 URL，也会下发 promotion.monitor_url 空对象。
          return !isObject(monitor) && !Array.isArray(monitor);
        });
        break;
      case 'halfComment':
        if (config.hideFeedAiButton) cleanDetailAi(data);
        break;
      case 'like':
        cleanRewardPayload(data);
        if (isObject(data.status)) cleanInterface(data.status);
        break;
      case 'taskDisplay':
        disableFlag(data, 'show');
        clearCount(data, 'show_time');
        removeKeys(data, ['popup', 'popup_new', 'popup_202512']);
        break;
      case 'taskCenter':
        if (isObject(data.data)) removeKeys(data.data, [
          'activityLayer', 'business_layer', 'newback_popup', 'newback_layer',
          'newback_redpacket_layer', 'channel_redpacket_layer', 'windfall_layer', 'guest_withdraw_layer'
        ]);
        break;
      case 'dmEntrance':
        if (config.simpleMode) {
          removeKeys(data.ext, ['discovery_group_scheme']);
          if (typeof data.multilingualism?.discovery_group_label === 'string') data.multilingualism.discovery_group_label = '';
        }
        break;
      case 'dmList':
        if (config.simpleMode && Array.isArray(data.user_list)) {
          data.user_list = data.user_list.filter(entry => !isPromotionConversation(entry));
        }
        break;
      case 'aiPrompt':
        if (config.hideFeedAiButton && (data.code === 0 || data.code === 100000) && isObject(data.data)) data.data = {};
        break;
      case 'notice':
        if (Array.isArray(data.messages)) data.messages = data.messages.filter(message =>
          Number(message?.type) !== 47 || (!['广告', '廣告', '荐读', '粉丝头条'].includes(message.msg_card?.ad_tag?.text)
            && message.msg_card?.actionlog?.source !== 'ad'));
        if (Array.isArray(data.messages)) data.messages = data.messages.filter(message => {
          const user = message?.msg_card?.title?.main_user;
          return String(user?.idstr ?? user?.id ?? '') !== '6336710565';
        });
        break;
      case 'meCards': cleanMeCards(data); break;
      case 'avatar':
        if (config.hideHomeTabAvatar && data.bubble_type === 0 && data.scene === 0 && data.group_type === 1
          && typeof data.text === 'string' && typeof data.extparams === 'string' && typeof data.image === 'string'
          && /^https:\/\/tvax[1-9]\d*\.sinaimg\.cn\//.test(data.image)) data.image = '';
        break;
      case 'unread':
        if (Number.isSafeInteger(data.timeStamp) && isObject(data.remind_settings)) {
          for (const key of PROMOTION_REMINDER_KEYS) {
            if (isObject(data.ext)) clearCount(data.ext, key);
            if (isObject(data.ext_new?.[key])) clearCount(data.ext_new[key], 'count');
          }
          if (config.hideHomeTabRedDot) for (const key of ['status_home', 'status_hot_home']) clearCount(data, key);
          if (config.hideMessageTabNumber) clearCount(data, 'folder_total_unread');
        }
        break;
      case 'refresh': {
        const flags = ['p_ad_redPacket_enable', 'p_feed_ai_vote_ios_enable',
          'p_feed_ruibin_enable_ai_vote', 'p_vote_topic_guide_enable'];
        cleanPromotionExperiments(data.value);
        for (const key of flags) {
          if (data.value?.[key] === true) data.value[key] = false;
          else if (data.value?.[key] === 'true') data.value[key] = 'false';
        }
        const key = 'p_feed_home_auto_refresh_ea1', value = data.value?.[key];
        if (typeof config.homeAutoRefresh !== 'boolean' || !isObject(data.value)) break;
        if (typeof value === 'boolean') data.value[key] = config.homeAutoRefresh;
        else if (value === 'true' || value === 'false') data.value[key] = String(config.homeAutoRefresh);
        break;
      }
      case 'homeSuperTopic': {
        cleanPromotionExperiments(data.ab_data);
        const key = 'p_sg_left_discovery_positive_a_enable';
        if (isObject(data.ab_data)) {
          if (data.ab_data[key] === 'true') data.ab_data[key] = 'false';
          else if (data.ab_data[key] === true) data.ab_data[key] = false;
        }
        break;
      }
      case 'activeAdConfig': case 'guestAdConfig': case 'adConfig': {
        if (route !== 'adConfig') hideHomeTaskButton(data.feed_redpacket);
        if (route === 'activeAdConfig' && config.simpleMode && typeof data.groupscheme === 'string'
          && /^sinaweibo:\/\/cardlist\?(?:[^&#]*&)*containerid=[^&#]+/i.test(data.groupscheme)) delete data.groupscheme;
        removeKeys(data, ['checkin_popup', 'video_redpacket', 'task_popup', 'ug_red_paper']);
        disableFlag(data.video_config?.red_packet, 'enable');
        if (config.hideFeedAiButton && isObject(data.ai_preload_config)) data.ai_preload_config = {};
        if (Array.isArray(data.floating_windows)) data.floating_windows = data.floating_windows.filter(window =>
          window?.type !== 'native' || !PROMOTION_FLOAT_TYPES.has(window.subtype));
        if (Array.isArray(data.floating_windows_force_show)) data.floating_windows_force_show =
          data.floating_windows_force_show.filter(type => !PROMOTION_FLOAT_TYPES.has(type));
        const ads = data.ug_adv;
        if (!isObject(ads)) break;
        disableFlag(ads.screen_ad, 'effective'); disableFlag(ads.feed_ad, 'effective');
        for (const entry of Array.isArray(ads.feed_ad_arr) ? ads.feed_ad_arr : []) disableFlag(entry, 'effective');
        for (const entry of Array.isArray(ads.hot_ad?.screen_ad) ? ads.hot_ad.screen_ad : []) disableFlag(entry, 'effective');
        disableFlag(ads.intercept_ad, 'switch');
        break;
      }
      case 'sdkBoot': case 'boot': {
        let hasOrders = false;
        if (Array.isArray(data.ads)) { data.ads = []; hasOrders = true; }
        if (Array.isArray(data.ads?.creatives)) { data.ads.creatives = []; hasOrders = true; }
        if (Array.isArray(data.cached_ad?.ads)) { data.cached_ad.ads = []; hasOrders = true; }
        if (hasOrders && !Object.hasOwnProperty.call(data, 'last_ad_show_interval')
          && /\/ad\/preload(?:[?#]|$)/i.test($request.url)) data.last_ad_show_interval = 86400;
        // 仅已有合法间隔字段按原类型延长，不创造位置权限或其他开关。
        for (const key of ['last_ad_show_interval', 'background_delay_display_time', 'lastAdShow_delay_display_time']) {
          if (typeof data[key] === 'number' && Number.isFinite(data[key]) && data[key] >= 0) data[key] = Math.max(data[key], 86400);
          else if (typeof data[key] === 'string' && /^\d+$/.test(data[key])) data[key] = String(Math.max(Number(data[key]), 86400));
        }
        break;
      }
      case 'groups': preferLatestGroup(data); break;
      case 'checkin': disableFlag(data, 'show'); break;
      case 'live':
        if (data.code === 100000 && Array.isArray(data.data)) data.data = [];
        break;
      case 'reminder':
        if (typeof data.exist_remind === 'boolean') {
          data.exist_remind = false;
          for (const key of ['bubble_dismiss_time', 'image_dismiss_time']) clearCount(data, key);
          for (const key of ['image', 'tag_image_english', 'tag_image_english_dark', 'tag_image_normal', 'tag_image_normal_dark']) {
            if (typeof data[key] === 'string') data[key] = '';
          }
        }
        break;
      // 频道和排序不表示广告；没有明确广告标志时透传。
      case 'videoChannels': break;
    }
  }
  function queryValue(url, name) {
    const query = url.split('#')[0].split('?')[1] || '';
    for (const part of query.split('&')) {
      const equals = part.indexOf('=');
      if (equals < 0 || part.slice(0, equals) !== name) continue;
      try { return decodeURIComponent(part.slice(equals + 1).replace(/\+/g, ' ')); }
      catch (_) { return undefined; }
    }
  }
  function readLiteSettings() {
    const settings = { ...LITE_DEFAULTS };
    try {
      const saved = JSON.parse($persistentStore.read(LITE_SETTINGS_KEY));
      if (isObject(saved)) for (const id of Object.keys(settings)) {
        if (saved[id] === 0 || saved[id] === 1) settings[id] = saved[id];
      }
    } catch (_) {}
    return settings;
  }
  function saveLiteSettings(response, settings) {
    const content = queryValue($request.url, 'content');
    if (typeof content !== 'string' || !content.trim()) return response;
    const next = { ...settings };
    for (const pair of content.split(',')) {
      const match = /^\s*(\d+)\s*:\s*([01])\s*$/.exec(pair);
      // 混合非法数据整体拒绝，避免客户端以为全部设置已生效。
      if (!match || !Object.hasOwnProperty.call(LITE_DEFAULTS, match[1])) return response;
      next[match[1]] = Number(match[2]);
    }
    try {
      if ($persistentStore.write(JSON.stringify(next), LITE_SETTINGS_KEY) !== true) return response;
    } catch (_) { return response; }
    return { ...response, retcode: 0, info: '操作成功', data: [] };
  }
  function unlockLiteIcons(value) {
    if (Array.isArray(value)) { value.forEach(unlockLiteIcons); return; }
    if (!isObject(value)) return;
    // 仅识别图标节点；不沿 user/vip_info 遍历，不触碰会员身份。
    if (Object.hasOwnProperty.call(value, 'icon_id') || Object.hasOwnProperty.call(value, 'icon_name')) {
      value.status = 0;
      if (Object.hasOwnProperty.call(value, 'forbidden')) value.forbidden = 0;
      for (const key of ['need_vip', 'lock', 'is_lock']) if (Object.hasOwnProperty.call(value, key)) value[key] = 0;
      if (Object.hasOwnProperty.call(value, 'have')) value.have = true;
      if (value.img === 'ic_card_supervip') value.img = '';
    }
    for (const key of ['card', 'cards', 'items', 'list', 'icons', 'data']) {
      if (value[key] && typeof value[key] === 'object') unlockLiteIcons(value[key]);
    }
  }
  // 轻享版继续使用 portal.php，原生极简页控制本地偏好。

  function cleanLite(response) {
    const action = queryValue($request.url, 'a');
    const settings = readLiteSettings();
    if (action === 'simple_setting') return saveLiteSettings(response, settings);
    if (['appicon', 'iconstyle', 'icon', 'skin'].includes(action)) {
      unlockLiteIcons(response.data);
      return response;
    }
    if (action === 'discover_all' && Array.isArray(response.data)) {
      const controls = { trends: '33', native_topic: '32', native_tl: '5' };
      response.data = response.data.filter(item => !controls[item?.type] || settings[controls[item.type]] === 1);
      return response;
    }
    if (action === 'get_searching_info') return {
      data: { expiration_time: '86400', cards: [{ tip: '搜索微博', word: '' }] }, info: '', retcode: 0
    };
    if (action === 'search_topic' && /[?&]feed(?:&|$)/.test($request.url)) return {
      data: [], info: '', retcode: 0, ext: {
        search_hot_simple: { title: '热门搜索', desc: '', more: '更多热搜' },
        search_hot: { title: '微博热搜榜', desc: '实时热点，每分钟更新一次', more: '' },
        search_city: { title: '同城热点', desc: '', more: '' }
      }
    };
    const data = response.data;
    if (!isObject(data)) return response;
    switch (action) {
      case 'simple':
        if (Array.isArray(data.cards)) for (const card of data.cards) {
          if (!Array.isArray(card?.items)) continue;
          for (const item of card.items) {
            if (!isObject(item) || !Object.hasOwnProperty.call(settings, String(item.id))) continue;
            item.content = settings[String(item.id)];
            item.status = '10';
            if (Object.hasOwnProperty.call(item, 'img')) item.img = '';
          }
        }
        break;
      case 'open_app':
        data.vip_lite_is_enabled = 1;
        data.vip_chang_app_icon = 1;
        data.vip_lite_index_recommand = settings['1'];
        data.vip_lite_trend_recommand = ['29', '8', '2', '28', '6', '7'].some(id => settings[id] === 1) ? 1 : 0;
        data.vip_lite_search_ent = settings['3'];
        data.vip_lite_search_city = settings['9'];
        data.at_trends_mode = settings['35'];
        data.gray_trends_mode = settings['35'];
        if (settings['25'] === 0) {
          if (Array.isArray(data.assistant_name)) data.assistant_name = [];
          if (Array.isArray(data.assistant_url)) data.assistant_url = [];
        }
        delete data.close_ad_setting;
        if (data.detail_banner_ad) data.detail_banner_ad = [];
        if (config.hideFeedAiButton) {
          disableFlag(data, 'search_ai_tab_enable');
          if (typeof data.search_ai_tab_scheme === 'string') data.search_ai_tab_scheme = '';
          removeKeys(data, ['ai_search_tips']);
        }
        break;
      case 'get_coopen_ads': response.data = { display_ad: 1 }; break;
      case 'trends': {
        const controls = { user_footprint: '29', banner: '8', discover: '2', profile_accessrecord: '28', topics: '6', native_content: '7' };
        const removed = new Set(['banner']); // 横幅广告始终清理。
        for (const key of Object.keys(controls)) if (settings[controls[key]] === 0) removed.add(key);
        if (['33', '3', '9', '36'].every(id => settings[id] === 0)) removed.add('search_topic');
        for (const key of removed) delete data[key];
        if (Array.isArray(data.order)) data.order = data.order.filter(key => !removed.has(key));
        break;
      }
      case 'user_center':
        if (Array.isArray(data.cards)) data.cards = data.cards.filter(card => card?.items?.[0]?.type !== 'personal_vip');
        break;
      case 'search_topic':
        if (data.search_topic?.cards && typeof data.search_topic.cards === 'object') {
          data.search_topic.cards = Object.values(data.search_topic.cards).filter(card => card?.type !== 'searchtop');
        }
        delete data.trending_topic;
        break;
    }
    return response;
  }
  function cleanPromotionExperiments(value) {
    if (!isObject(value)) return;
    const flags = ['p_feed_vip_like_anim_enable', 'p_feed_push_taskrewards_like_enable',
      'p_feed_attitude_bar_show_reward_enable', 'p_feed_content_show_reward_guide_enable'];
    if (typeof value.p_push_layer_reward_enable === 'string') value.p_push_layer_reward_enable = '';
    else disableFlag(value, 'p_push_layer_reward_enable');
    if (config.hideFeedAiButton) flags.push('p_mm_half_ai_search_ios',
      'p_searchall_half_zhisou', 'p_enable_detail_dyna_btn_bar');
    for (const key of flags) {
      if (value[key] === true) value[key] = false;
      else if (value[key] === 'true' || value[key] === 'True') value[key] = 'false';
    }
  }
  function removeKeys(object, keys) {
    if (isObject(object)) for (const key of keys) delete object[key];
  }
  function cleanRewardPayload(object) {
    // 仅用于点赞回包顶层，不改点赞状态、计数、错误码或普通提示。
    const hasReward = ['task', 'task_info', 'external_task', 'ug_info', 'ug_task',
      'ug_red_paper', 'redpacket', 'red_packet', 'hongbao', 'reward_info', 'incentive_info']
      .some(key => isObject(object[key]) || Array.isArray(object[key]));
    if (hasReward) removeKeys(object, ['float_info', 'popup', 'dialog', 'alert']);
    removeKeys(object, ['task', 'task_info', 'external_task', 'ug_info', 'ug_task',
      'ug_red_paper', 'redpacket', 'red_packet', 'hongbao', 'reward_info', 'incentive_info']);
  }
  function clearCount(object, key) {
    if (Number.isSafeInteger(object[key]) && object[key] >= 0) object[key] = 0;
  }
  function disableFlag(object, key) {
    if (!isObject(object)) return;
    if (object[key] === true) object[key] = false;
    else if (object[key] === 1) object[key] = 0;
    else if (object[key] === '1') object[key] = '0';
  }
  function hideHomeTaskButton(button) {
    if (!isObject(button) || !['0', '1'].includes(button.type)
      || typeof button.icon !== 'string' || typeof button.scheme !== 'string') return;
    const isCheckin = /^https:\/\/m\.weibo\.cn\/c\/checkin(?:[?#]|$)/i.test(button.scheme);
    const isGuestCheckin = /\/(?:hongbao|redpocket_white)\.png(?:[?#]|$)/i.test(button.icon)
      && /^sinaweibo:\/\/login\?(?:[^&#]*&)*ug_guest=1(?:[&#]|$)/i.test(button.scheme);
    if (!isCheckin && !isGuestCheckin) return;
    button.type = '0';
    for (const key of ['icon', 'icon_reverse', 'pre_icon', 'pre_icon_reverse', 'finish_icon', 'guide']) {
      if (typeof button[key] === 'string') button[key] = '';
    }
  }
  function isAd(post) {
    if (!isObject(post)) return false;
    const isFanHeadline = post.mblogtypename === '粉丝头条'
      || post.content_auth_info?.content_auth_title === '粉丝头条'
      || (Array.isArray(post.tag_struct) && post.tag_struct.some(tag =>
        ['粉丝头条', 'fans_headline'].includes(tag?.otype)
        || ['粉丝头条', 'fans_headline'].includes(tag?.tag_name)
        || ['粉丝头条', 'fans_headline'].includes(tag?.name)));
    return isFanHeadline || post.ad_marked === true || Number(post.is_ad) === 1
      || ['广告', '廣告', '热推'].includes(post.mblogtypename)
      || ['广告', '廣告'].includes(post.content_auth_info?.content_auth_title)
      || post.promotion?.type === 'ad' || post.page_info?.actionlog?.source === 'ad'
      || [true, 1, '1'].includes(post.ads_material_info?.is_ads)
      || ((isDiscovery || isSearch || route === 'video') && Number(post.ad_state) === 1);
  }
  function removeItem(item) {
    if (!isObject(item)) return false;
    if (isHotSearchTitle(item)) return true;
    if ((isDiscovery || isSearch) && config.hideFeedAiButton && isSearchAiCard(item)) return true;
    if (isDetail && isDetailRecommendation(item)) return true;
    const post = item.data ?? item.status ?? item.mblog ?? item;
    if (isAd(post)) return true;
    if (route === 'home' && item.category === 'group'
      && ['super_topic_recommend_card', 'recommend_video_card'].includes(item.trend_name)) return true;
    if (route === 'profile' && isProfilePromotion(item)) return true;
    // 必须移除卡片本身，仅删除 data.tip_msg 会留下背景、关闭按钮和占位高度。
    if (isDetail && item.category === 'detail' && item.type === 'comment_header_tip') return true;
    // 详情正文与评论间的原生广告按明确标记过滤，不按卡型、标题或按钮文案删除。
    if (isDetail && (item.category === 'card' || item.category === 'wboxcard')
      && ([true, 1, '1'].includes(item.data?.is_ad_card)
        || item.data?.actionlog?.source === 'ad')) return true;
    const detailType = item.data?.adType ?? item.adType;
    if (isDetail && (['广告', '廣告', '热推'].includes(detailType)
      || ['相关内容', '相关评论', '推荐', '推薦', '荐读'].includes(detailType)
      || item.type === 'trend' || [true, 1, '1'].includes(item.commentAdType)
      || Number(item.data?.card_type) === 6
      || (config.hideFeedAiButton && isSearchAiCard(item) && [236, '236'].includes(item.data?.card_type)))) return true;
    if (isDiscovery || isSearch) {
      if (isCommercialFinderRow(item) || [118, 247].includes(Number(post?.card_type))) return true;
      if (config.hideFeedAiButton && Number(post?.card_type) === 22 && typeof post.scheme === 'string'
        && /^sinaweibo:\/\/messagelist\?(?:[^&#]*&)*send_from=trending_discover_zhisou(?:[&#]|$)/.test(post.scheme)) return true;
    }
    return false;
  }
  function isCommercialFinderRow(item) {
    if (item.category && item.category !== 'card') return false;
    const card = isObject(item.data) ? item.data : item;
    // 普通频道也使用 19 型。仅处理发现横排的明确槽位、广告标记或商业图背景。
    if (Number(card.card_type) !== 19 || (card.itemid ?? item.itemId) !== 'finder_channel') return false;
    const slot = card.posid;
    const background = item.style?.background?.imgUrl;
    return (typeof slot === 'string' && slot.trim() !== '' && slot.trim() !== '0')
      || (Number.isSafeInteger(slot) && slot > 0)
      || card.is_ads === true || card.actionlog?.source === 'ad' || card.promotion?.type === 'ad'
      || isCommercialArtwork(background)
      || (Array.isArray(card.group) && card.group.length > 0 && card.group.every(isCommercialFinderIcon));
  }
  function isCommercialArtwork(url) {
    return typeof url === 'string' && /(?:\/(?:bigday|ads)\/|\/[^/?#]*bigday[^/?#]*\.(?:png|jpe?g|webp|gif)(?:[?#]|$))/i.test(url);
  }
  function isCommercialFinderIcon(icon) {
    return icon?.is_ads === true || icon?.promotion?.type === 'ad' || icon?.actionlog?.source === 'ad'
      || isCommercialArtwork(icon?.pic)
      || [icon?.itemid, icon?.action_log?.ext].some(value => typeof value === 'string'
        && /(?:^|[&|])adid[=:][^&|\s]+/.test(value));
  }
  function isDetailRecommendation(item) {
    if (!isObject(item)) return false;
    const title = item.header?.title;
    const titleText = typeof title === 'string' ? title : title?.content;
    const dataTitle = item.data?.title;
    const labels = [titleText, item.title, typeof dataTitle === 'string' ? dataTitle : dataTitle?.content,
      item.data?.desc, item.type];
    // 仅看当前节点标记；子卡递归过滤后再清空组，不能因一张广告丢掉普通兄弟卡。
    return labels.some(label => typeof label === 'string' && /推荐|荐读|recommend/i.test(label))
      || Number(item.data?.card_ad_style) === 1;
  }
  function isProfilePromotion(item) {
    // 不按“设置”文字匹配，保留微博本身及普通模块的设置按钮。
    if (item.itemId === 'weibo_local_settings_v3') return true;
    if (item.category === 'feed') return false;
    if (item.category === 'cell' && item.type === 'title' && item.itemId === 'mine_attent_title') return true;
    if (item.category === 'mine' && item.type === 'mineAttent' && /^100505_-_meattent_-_\d+$/.test(item.itemId)) return true;
    if (['profile_vip_entry', '100505_-_productcenter', '100505_-_promote', '100505_-_newusertask',
      '100505_-_vipkaitong', '100505_-_hongbao2022', '100505_-_adphoto'].includes(item.itemId)) return true;
    if (item.category === 'card' && Number(item.data?.card_type) === 236) return true;
    function matches(value) {
      if (typeof value === 'string') return /^(?:AI\s*角色(?:伴聊)?|造浪吧[！!\s]*国庆(?:档|檔)?)$/i.test(value.trim());
      return isObject(value) && ['content', 'text', 'title'].some(key => matches(value[key]));
    }
    return [item.header?.title, item.title, item.data?.title, item.data?.desc].some(matches);
  }
  function cleanMeCards(response) {
    if (response.ok !== 1 || !isObject(response.data)) return;
    for (const key of ['opened', 'closed']) {
      if (!Array.isArray(response.data[key])) continue;
      response.data[key] = response.data[key].filter(card => {
        if (ME_CARD_PROMOTIONS.has(card?.itemId) || hasMeCardAd(card)) return false;
        if (Array.isArray(card?.items)) {
          card.items = card.items.filter(item => !hasMeCardAd(item)
            && !(card.itemId === '100505_-_mypay_new' && isWalletOffer(item)));
        }
        return true;
      });
    }
  }
  function hasMeCardAd(card) {
    const monitors = card?.adData?.promotion?.monitor_url;
    return Array.isArray(monitors) && monitors.length > 0;
  }
  function isWalletOffer(card) {
    if (card?.category !== 'mine' || card.type !== 'card2') return false;
    const subtitle = card.content?.content;
    return subtitle === '可借额度' || (subtitle === '已临时开通'
      && Array.isArray(card.arrayText?.contents)
      && card.arrayText.contents.some(line => /^\d+(?:\.\d+)?(?:万)?额度$/.test(line?.content)));
  }
  function isPromotionConversation(entry) {
    const user = entry?.user;
    if (!isObject(user) || entry.group || entry.group_id || entry.is_group === true
      || entry.is_group === 1 || entry.is_group === '1') return false;
    const id = user.idstr || user.id;
    if ((typeof id === 'string' || Number.isSafeInteger(id)) && PROMOTION_DM_IDS.has(String(id))) return true;
    // 昵称可以重名；仅对带企业/机构认证的精确通知夹名称回退匹配。
    return user.verified === true && [2, 3, 5].includes(user.verified_type)
      && PROMOTION_DM_LABELS.has(user.name || user.screen_name);
  }
  function cleanDetailAi(data) {
    const footer = data.pageFooter;
    if (isObject(footer) && footer.type === 'detail_dynamic') footer.type = 'detail_default';
    // 保留共用的点赞、评论、转发等底栏成员，不移除整个 bottom_bar_dyna。
    for (const section of [data, data.detailInfo?.extend, data.detailInfo?.status]) {
      if (!isObject(section)) continue;
      removeKeys(section, ['ai_search_config', 'ask_zhisou']);
      removeKeys(section.bottom_bar_dyna?.cell_item, ['ai_search']);
    }
  }
  function cleanSearchAiMenu(data) {
    const footer = data.footer?.data;
    if (!Array.isArray(footer?.menus)) return;
    footer.menus = footer.menus.filter(menu => menu?.button_style !== 'search_expand'
      && !(typeof menu?.pic === 'string' && /(?:^|\/)\d+_ai\.(?:png|webp|gif|jpe?g)(?:[?#]|$)/i.test(menu.pic)));
  }
  function isSearchAiCard(item) {
    if (!isObject(item) || (item.category && item.category !== 'card')) return false;
    const data = isObject(item.data) ? item.data : item;
    if (data.mblog || data.status || data.user || typeof data.text === 'string') return false;
    const id = data.itemid ?? item.itemId;
    return [236, '236'].includes(data.card_type) || [647, '647'].includes(data.cate_id ?? item.cate_id)
      || (typeof id === 'string' && /(?:^|[-_])ai_summary(?:[-_]|$)/.test(id));
  }
  function cleanDetailShareRewards(data) {
    // 只清空两处已知分享载荷的红包弹窗字段，保留分享信息和原有字段结构。
    for (const share of [data.detailInfo?.extend?.sharecontent, data.loadedInfo?.serviceMap?.shareData]) {
      if (!isObject(share)) continue;
      for (const key of ['rp_alert_scheme', 'rp_share_tip', 'rp_passcode']) {
        if (Object.prototype.hasOwnProperty.call(share, key)) share[key] = '';
      }
    }
  }
  function cleanDetail(data) {
    cleanDetailShareRewards(data);
    if (isObject(data.detailInfo?.extend)) {
      if (config.hideFeedAiButton) removeKeys(data.detailInfo.extend, ['ai_search_config', 'ask_zhisou']);
      removeKeys(data.detailInfo.extend, ['reward_info', 'reward_scheme', 'reward_exhibition_type']);
      disableFlag(data.detailInfo.extend.alchemy_params, 'ug_red_envelope');
      delete data.detailInfo.extend.follow_data;
      delete data.detailInfo.extend.ai_vote_info;
    }
    const header = data.pageHeader?.data;
    if (!Array.isArray(header?.items)) return;
    header.items = header.items.filter(item => {
      if (item?.category === 'detail' && item.type === 'share') return false;
      if (item?.category === 'card' && Number(item.data?.card_type) === 248
        && item.data.itemid === 'top_searching' && item.data.is_detail === true) return false;
      if (isDetailRecommendation(item)) return false;
      if (item?.category === 'group' && Array.isArray(item.items) && item.items.length > 0) {
        const kept = item.items.filter(child => !(child?.category === 'card'
          && Number(child.data?.card_type) === 3 && child.data.actionlog?.cardid === 'wbg_goodsadvise'));
        if (kept.length === 0) return false;
        item.items = kept;
      }
      return true;
    });
  }
  function isHotSearchTitle(item) {
    if (!isDiscovery || !config.hideFeedAiButton || item.category !== 'cell' || item.type !== 'picCard') return false;
    // 真机 HAR：左侧彩色图标已绘入标题背景，右侧是单独的智搜图片和点击热区。
    const background = item.style?.background;
    const picture = item.picCard;
    return background?.imgUrl === 'https://simg.s.weibo.com/imgtool/20261203_band_ai_title_v5.png'
      && picture?.iconUrl === 'https://simg.s.weibo.com/imgtool/20261106_finder_new_click.png'
      && Array.isArray(picture.hotPoints) && picture.hotPoints.some(point => {
        const scheme = point?.click?.scheme;
        return typeof scheme === 'string' && /^sinaweibo:\/\/messagelist\?/i.test(scheme)
          && queryValue(scheme, 'send_from') === 'trending_discover_zhisou';
      });
  }
  function cleanContent(node) {
    if (!isObject(node)) return;
    cleanInterface(node);
    if (isDetail) delete node.tip_msg;
    if ((isDiscovery || isSearch) && isObject(node.loadedInfo)) {
      delete node.loadedInfo.searchBarContent;
      delete node.loadedInfo.headerBack;
      // 发现页头部可单独下发搜索框「问智搜」样式，不能只过滤搜索结果卡。
      if (config.hideFeedAiButton) delete node.loadedInfo.searchBarStyleInfo;
    }
    for (const key of ['items', 'statuses', 'cards', 'card_group', 'datas', 'reposts', 'hot_reposts', 'comments', 'hot_comments']) {
      if (!Array.isArray(node[key])) continue;
      const kept = [];
      for (const item of node[key]) {
        if (removeItem(item)) continue;
        const hadItems = Array.isArray(item?.items) && item.items.length > 0;
        const card = item?.data;
        const hadBigDay = (isDiscovery || isSearch) && Number(card?.card_type) === 19
          && Array.isArray(card.group) && card.group.length > 0;
        if (isObject(item)) {
          const post = item.data ?? item.status ?? item.mblog ?? item;
          if (isObject(post)) {
            cleanPostPromotions(post);
            if (isDiscovery || isSearch) cleanSearchCard(post, item.itemId);
            if (route === 'home') cleanHomePictures(post);
          }
          cleanContent(item);
        }
        if (hadBigDay && card.group.length === 0) continue;
        // 广告或智搜过滤后空组连同标题移除，混合组仍保留普通卡。
        if (hadItems && item.items.length === 0
          && (route === 'profile' || (isDetail && item.category === 'group')
            || ((isDiscovery || isSearch) && item.category === 'group'))) continue;
        kept.push(item);
      }
      node[key] = kept;
    }
    // build_comments 的评论列表使用 data 数组；只在详情路由按同一规则处理。
    if (isDetail && Array.isArray(node.data)) {
      node.data = node.data.filter(item => !removeItem(item));
      for (const item of node.data) cleanContent(item);
    }
    // 只遍历响应容器，不进入 retweeted_status、正文和用户对象。
    for (const key of ['lists', 'channels']) {
      if (Array.isArray(node[key])) for (const child of node[key]) cleanContent(child);
    }
    for (const key of ['data', 'status', 'mblog', 'detailInfo', 'payload', 'header', 'pageHeader', 'channelInfo', 'reply_comment']) cleanContent(node[key]);
    if (isDiscovery || isSearch) cleanSearchCard(node);
  }
  function cleanInterface(post) {
    // 个人资料头部的会员推广不在 items 卡片列表中，保留头像、会员图标及用户信息。
    if (route === 'profile' && post.category === 'mine' && post.type === 'header'
      && post.itemId === 'profileme_mine_head'
      && /^vipcenter_(?:fhy_)?out_\d+_adsystem$/.test(post.vipView?.itemId)) delete post.vipView;
    for (const status of [post, post.retweeted_status]) {
      if (!isObject(status)) continue;
      removeKeys(status, ['like_video_animation', 'action_button_icon_dic', 'reward_info',
        'reward_scheme', 'reward_exhibition_type']);
      disableFlag(status.alchemy_params, 'ug_red_envelope');
      removeKeys(status.video_info, ['forward_redpacket_info', 'video_reward']);
      // 界面精简不再修改评论气泡、角标或用户的会员装饰。
      if (config.hideFeedAiButton) removeKeys(status, ['ask_zhisou', 'ai_search_config']);
      // 投票可以附着在正常微博及被转发原文上，只删除入口，不过滤整条微博。
      if (isObject(status.extend_info)) delete status.extend_info.ai_vote_info;
      disableFlag(status.page_info?.media_info, 'vote_is_show');
    }
    if (route === 'home' || isDetail) {
      cleanPostAdTags(post);
      cleanPostAdTags(post.retweeted_status);
    }
    const nativeAd = post.extend_info?.ad_nature?.ad_nature;
    if (post.ad_tag_nature?.otype === 'adFeedDarwinTag' && (nativeAd === true || nativeAd === 'true')) {
      delete post.ad_tag_nature;
      delete post.extend_info.ad_nature;
    }
    const cells = post.bottom_bar_dyna?.cell_item;
    if (config.hideFeedAiButton && isObject(cells?.ai_search)) delete cells.ai_search;
    const media = post.page_info?.media_info;
    if (config.hidePlaybackCompletionActions && Array.isArray(media?.play_completion_actions)) media.play_completion_actions = [];
  }
  function cleanPostAdTags(post) {
    if (Array.isArray(post?.tag_struct)) post.tag_struct = post.tag_struct.filter(tag => tag?.otype !== 'adFeedDarwinTag');
  }
  function cleanSearchCard(card, wrapperId) {
    const type = Number(card.card_type);
    if (type === 19 && Array.isArray(card.group)) card.group = card.group.filter(entry => {
      if ((card.itemid ?? wrapperId) === 'finder_channel' && isCommercialFinderIcon(entry)) return false;
      return ![entry?.itemid, entry?.action_log?.ext].some(value => typeof value === 'string' && /(?:^|[&|])adid[=:]bigday_[^&|]+/.test(value));
    });
    if (type === 17) cleanHotSearch(card);
    else if (type === 235 && Array.isArray(card.channel_list)) card.channel_list.forEach(cleanHotSearch);
    if (Array.isArray(card.card_group)) card.card_group = card.card_group.filter(entry => entry?.ad_marked !== true && !entry?.promotion);
  }
  function preferLatestGroup(data) {
    // 轻享版共用此业务入口；默认分组及双页结构交由客户端原生偏好控制。
    if (queryValue($request.url, 'c') === 'weicoabroad') return;
    if (!Array.isArray(data.pageDatas)) return;
    const home = data.pageDatas.find(page => page?.pageId === 'homeFeed' || page?.pageDataType === 'homeFeed');
    if (!Array.isArray(home?.categories)) return;
    for (const category of home.categories) {
      if (!Array.isArray(category?.pageDatas)) continue;
      const index = category.pageDatas.findIndex(group => group?.title === '最新微博');
      if (index < 0) continue;
      const [latest] = category.pageDatas.splice(index, 1);
      category.pageDatas.unshift(latest);
      data.defaultPageId = 'homeFeed';
      return;
    }
  }

  function cleanHomePictures(post) {
    if (!isObject(post.pic_infos)) return;
    for (const picture of Object.values(post.pic_infos)) {
      if (typeof picture?.original?.url !== 'string') continue;
      const url = picture.original.url.replace('orh1080', 'oslarge');
      for (const size of ['largest', 'thumbnail', 'large', 'middleplus', 'mw2000', 'bmiddle']) {
        if (isObject(picture[size])) picture[size].url = url;
      }
    }
  }
  function cleanPostPromotions(post) {
    delete post.common_struct;
    delete post.semantic_brand_params;
    if (isObject(post.extend_info)) {
      delete post.extend_info.shopwindow_cards;
      delete post.extend_info.ad_semantic_brand;
    }
  }
  function cleanHotSearch(card) {
    if (!card || typeof card !== 'object') return;
    for (const key of ['group', 'group_unfold']) {
      if (Array.isArray(card[key])) {
        card[key] = card[key].filter(entry => entry?.ad_marked !== true && !entry?.promotion
          && !(typeof entry?.itemid === 'string' && /is_ad_pos|city_code/.test(entry.itemid)));
      }
    }
  }

})();
