function main(config) {
  const ICON_BASE = 'https://cdn.jsdelivr.net/gh/Koolson/Qure/IconSet/Color/';
  const icon = (name) => `${ICON_BASE}${name}.png`;
  const TEST_URL = 'https://www.gstatic.com/generate_204';
  const CN_DNS = [
    'https://dns.alidns.com/dns-query',
    'https://doh.pub/dns-query',
  ];

  const globalExcludePattern =
    'AHK|排除1|排除2|5x|倍率|剩余流量|过期|回国|群|官网|客服|订阅|流量|套餐|到期|Expire|Traffic|频道|邀请|TG|测试|Test';
  const globalExcludeStr = `(?i)${globalExcludePattern}`;
  const globalExclude = new RegExp(globalExcludePattern, 'i');

  const regionDefs = [
    ['香港', '港|香港|🇭🇰|\\bHK\\b|\\bHKG\\b|Hong\\s*Kong', 'Hong_Kong'],
    ['台湾', '台|臺|台湾|台灣|🇹🇼|\\bTW\\b|\\bTWN\\b|\\bTaiwan\\b|\\bTaipei\\b|\\bTPE\\b|\\bTSA\\b|\\bKHH\\b', 'Taiwan'],
    ['日本', '日|日本|东京|大阪|🇯🇵|\\bJP\\b|\\bJPN\\b|\\bJapan\\b|\\bTokyo\\b|\\bOsaka\\b|\\bNRT\\b|\\bHND\\b|\\bKIX\\b|\\bCTS\\b|\\bFUK\\b', 'Japan'],
    ['新加坡', '坡|新加坡|狮城|🇸🇬|\\bSG\\b|\\bSGP\\b|\\bSIN\\b|\\bXSP\\b|Singapore', 'Singapore'],
    ['韩国', '韩|韓|韩国|韓國|首尔|首爾|🇰🇷|\\bKR\\b|\\bKOR\\b|\\bKorea\\b|\\bSeoul\\b|\\bICN\\b', 'Korea'],
    ['美国', '美国|美國|美东|美東|美西|美中|美南|美港|美日|中美|美专|美專|🇺🇸|\\bUS\\b|\\bUSA\\b|\\bUnited\\s*States\\b|\\bAmerica\\b|\\bSJC\\b|\\bJFK\\b|\\bLAX\\b|\\bORD\\b|\\bSFO\\b|\\bSEA\\b|\\bIAD\\b|\\bEWR\\b', 'United_States', 'select', false],
  ].map(([name, pattern, iconName, type = 'url-test', hidden = true]) => ({
    name,
    type,
    hidden,
    filter: `(?i)(?:${pattern})`,
    regex: new RegExp(`(?:${pattern})`, 'i'),
    icon: icon(iconName),
  }));

  const allProxyNames = (Array.isArray(config.proxies) ? config.proxies : [])
    .map((p) => (p && typeof p.name === 'string' ? p.name : ''))
    .filter((name) => name && !globalExclude.test(name));

  const matchedRegions = regionDefs.filter((r) => allProxyNames.some((n) => r.regex.test(n)));
  const isSingleMode = matchedRegions.length <= 1;

  const proxyGroups = isSingleMode
    ? [
        {
          name: 'Proxy',
          type: 'select',
          'include-all': true,
          'exclude-filter': globalExcludeStr,
          icon: icon('Rocket'),
        },
      ]
    : (() => {
        const activeRegions = new Set(matchedRegions.map((r) => r.name));
        const fallbackRegions = ['香港', '新加坡', '日本', '台湾', '美国'].filter((n) => activeRegions.has(n));
        const hasFallback = fallbackRegions.length > 0;
        const isAvailable = (n) =>
          n === 'DIRECT' || n === 'REJECT' || (n === 'Fallback' ? hasFallback : activeRegions.has(n));

        const selectGroups = [
          ['Proxy', ['Fallback', '香港', '台湾', '日本', '新加坡', '美国', '韩国', 'DIRECT'], 'Rocket'],
          ['Google', ['美国', '香港', '台湾', '日本', '新加坡', '韩国'], 'Google_Search'],
          ['AI', ['美国', '新加坡', '日本', '香港', '台湾'], 'AI'],
          ['Games', ['香港', '台湾', '日本', '新加坡', '美国', 'DIRECT'], 'Steam'],
          ['GitHub', ['香港', '台湾', '日本', '新加坡', '美国', '韩国'], 'GitHub'],
          ['Telegram', ['香港', '台湾', '日本', '新加坡', '美国', '韩国'], 'Telegram'],
        ].map(([name, candidates, iconName]) => {
          const proxies = candidates.filter(isAvailable);
          return { name, type: 'select', proxies: proxies.length ? proxies : ['DIRECT'], icon: icon(iconName) };
        });

        const regionGroups = matchedRegions.map((r) => ({
          name: r.name,
          type: r.type,
          hidden: r.hidden,
          'include-all': true,
          filter: r.filter,
          'exclude-filter': globalExcludeStr,
          icon: r.icon,
          ...(r.type === 'url-test' && {
            interval: 300,
            tolerance: 50,
            lazy: true,
            url: TEST_URL,
            'empty-fallback': 'REJECT',
            'max-failed-times': 3,
          }),
        }));

        return [
          ...selectGroups,
          ...(hasFallback
            ? [
                {
                  name: 'Fallback',
                  type: 'fallback',
                  url: TEST_URL,
                  interval: 300,
                  hidden: true,
                  proxies: fallbackRegions,
                  icon: icon('ULB'),
                },
              ]
            : []),
          ...regionGroups,
          {
            name: 'ALL',
            type: 'select',
            'include-all': true,
            'exclude-filter': globalExcludeStr,
            icon: icon('Global'),
          },
        ];
      })();

  const target = (groupName) => (isSingleMode ? 'Proxy' : groupName);
  const mrs = (behavior, url) => ({ type: 'http', behavior, format: 'mrs', interval: 86400, url });
  const dn = (url) => mrs('domain', url);
  const ip = (url) => mrs('ipcidr', url);

  Object.assign(config, {
    'mixed-port': 7890,
    'allow-lan': true,
    ipv6: false,
    mode: 'rule',
    'log-level': 'info',
    'bind-address': '*',
    'unified-delay': true,
    'tcp-concurrent': true,
    'keep-alive-interval': 60,
    'find-process-mode': 'strict',
    tun: {
      enable: true,
      stack: 'mips',
      mtu: 9000,
      'auto-route': true,
      'strict-route': false,
      'auto-detect-interface': true,
      'dns-hijack': ['any:53', 'tcp://any:53'],
    },
    dns: {
      enable: true,
      listen: '127.0.0.1:53',
      'cache-algorithm': 'arc',
      ipv6: false,
      'respect-rules': true,
      'prefer-h3': false,
      'use-system-hosts': true,
      'enhanced-mode': 'fake-ip',
      'fake-ip-range': '198.18.0.1/16',
      'default-nameserver': ['223.5.5.5', '119.29.29.29'],
      'proxy-server-nameserver': [...CN_DNS],
      'direct-nameserver': [...CN_DNS],
      nameserver: [
        'https://cloudflare-dns.com/dns-query',
        'https://dns.google/dns-query',
      ],
      'nameserver-policy': {
        '+.msftconnecttest.com': 'system://',
        '+.msftncsi.com': 'system://',
        '+.huazhu.com': 'system://',
        'rule-set:Direct,Private,China': [...CN_DNS],
      },
      'fake-ip-filter': [
        '+.msftconnecttest.com',
        '+.msftncsi.com',
        '+.huazhu.com',
        'rule-set:Direct',
        'rule-set:Private',
        'rule-set:China',
        'rule-set:Fakeip_filter',
      ],
    },
    hosts: {
      'services.googleapis.cn': 'services.googleapis.com',
      '+.mcdn.bilivideo.com': ['0.0.0.0'],
      '+.mcdn.bilivideo.cn': ['0.0.0.0'],
      '+.edge.mountaintoys.cn': ['0.0.0.0'],
      '+.h2.smtcdns.net': ['0.0.0.0'],
    },
    experimental: {
      'quic-go-disable-gso': true,
    },
    profile: {
      'store-selected': true,
      'store-fake-ip': true,
    },
    sniffer: {
      enable: true,
      sniff: {
        HTTP: {
          ports: [80, '8080-8880'],
          'override-destination': true,
        },
        TLS: {
          ports: [443, 8443],
        },
        QUIC: {
          ports: [443, 8443],
        },
      },
      'skip-domain': ['Mijia Cloud', '+.push.apple.com'],
    },
    'external-ui-name': 'zashboard',
    'external-ui': 'ui',
    'external-ui-url': 'https://github.com/Zephyruso/zashboard/releases/latest/download/dist.zip',
    'external-controller': '127.0.0.1:9090',
    'proxy-groups': proxyGroups,
    'rule-providers': {
      Ad: dn('https://github.com/Jarv1s0/RuleList/raw/release/clash/ad.mrs'),
      Direct: dn('https://github.com/666OS/rules/raw/release/mihomo/domain/Direct.mrs'),
      Private: dn('https://fastly.jsdelivr.net/gh/appshubcc/bett-rules@meta/geo/geosite/private.mrs'),
      Download: dn('https://github.com/666OS/rules/raw/release/mihomo/domain/Download.mrs'),
      Fakeip_filter: dn('https://fastly.jsdelivr.net/gh/appshubcc/bett-rules@meta/geo/geosite/fakeip-filter.mrs'),
      Ai: dn('https://fastly.jsdelivr.net/gh/appshubcc/bett-rules@meta/geo/geosite/category-ai-!cn.mrs'),
      Github: dn('https://github.com/666OS/rules/raw/release/mihomo/domain/GitHub.mrs'),
      Telegram: dn('https://github.com/666OS/rules/raw/release/mihomo/domain/Telegram.mrs'),
      Steamcn: dn('https://github.com/Jarv1s0/RuleList/raw/release/clash/SteamCN.mrs'),
      Gamescn: dn('https://fastly.jsdelivr.net/gh/appshubcc/bett-rules@meta/geo/geosite/category-games@cn.mrs'),
      Games: dn('https://fastly.jsdelivr.net/gh/appshubcc/bett-rules@meta/geo/geosite/category-games.mrs'),
      Applecn: dn('https://github.com/666OS/rules/raw/release/mihomo/domain/AppleCN.mrs'),
      Googlecn: dn('https://github.com/DustinWin/ruleset_geodata/releases/download/mihomo-ruleset/google-cn.mrs'),
      Google: dn('https://github.com/666OS/rules/raw/release/mihomo/domain/Google.mrs'),
      Microsoftcn: dn('https://github.com/DustinWin/ruleset_geodata/releases/download/mihomo-ruleset/microsoft-cn.mrs'),
      Gfw: dn('https://github.com/DustinWin/ruleset_geodata/releases/download/mihomo-ruleset/gfw.mrs'),
      Proxy: dn('https://github.com/666OS/rules/raw/release/mihomo/domain/Proxy.mrs'),
      China: dn('https://github.com/666OS/rules/raw/release/mihomo/domain/China.mrs'),
      Aiip: ip('https://github.com/666OS/rules/raw/release/mihomo/ip/AI.mrs'),
      Telegramip: ip('https://github.com/666OS/rules/raw/release/mihomo/ip/Telegram.mrs'),
      Googleip: ip('https://github.com/666OS/rules/raw/release/mihomo/ip/Google.mrs'),
      Proxyip: ip('https://github.com/666OS/rules/raw/release/mihomo/ip/Proxy.mrs'),
      Cnip: ip('https://github.com/Jarv1s0/RuleList/raw/release/clash/cnIP.mrs'),
    },
    rules: [
      'DOMAIN-SUFFIX,msftconnecttest.com,DIRECT',
      'DOMAIN-SUFFIX,msftncsi.com,DIRECT',
      'DOMAIN-SUFFIX,huazhu.com,DIRECT',
      'DOMAIN-KEYWORD,1ytsub,DIRECT',
      'DOMAIN-KEYWORD,jarv1s,DIRECT',
      'IP-CIDR,192.3.117.171/32,DIRECT,no-resolve',
      'PROCESS-NAME,dota2.exe,DIRECT',
      `PROCESS-NAME,ChatGPT.exe,${target('AI')}`,
      `PROCESS-NAME,codex.exe,${target('AI')}`,
      `PROCESS-NAME,language_server_windows_x64.exe,${target('AI')}`,
      `PROCESS-NAME,Antigravity.exe,${target('AI')}`,
      'RULE-SET,Ad,REJECT',
      'RULE-SET,Private,DIRECT',
      'RULE-SET,Direct,DIRECT',
      'RULE-SET,Steamcn,DIRECT',
      'RULE-SET,Download,DIRECT',
      'RULE-SET,Applecn,DIRECT',
      'RULE-SET,Microsoftcn,DIRECT',
      `RULE-SET,Ai,${target('AI')}`,
      `RULE-SET,Github,${target('GitHub')}`,
      `RULE-SET,Telegram,${target('Telegram')}`,
      'RULE-SET,Gamescn,DIRECT',
      `RULE-SET,Games,${target('Games')}`,
      'RULE-SET,Googlecn,DIRECT',
      `RULE-SET,Google,${target('Google')}`,
      'RULE-SET,Gfw,Proxy',
      'RULE-SET,Proxy,Proxy',
      'RULE-SET,China,DIRECT',
      `RULE-SET,Aiip,${target('AI')},no-resolve`,
      `RULE-SET,Telegramip,${target('Telegram')},no-resolve`,
      `RULE-SET,Googleip,${target('Google')},no-resolve`,
      'RULE-SET,Proxyip,Proxy,no-resolve',
      'RULE-SET,Cnip,DIRECT,no-resolve',
      'MATCH,Proxy',
    ],
  });

  return config;
}