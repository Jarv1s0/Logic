function main(config) {
  const globalExcludeStr =
    '(?i)AHK|排除1|排除2|5x|倍率|剩余流量|过期|回国|群|官网|客服|订阅|流量|套餐|到期|Expire|Traffic|频道|邀请|TG|测试|Test';
  const globalExclude =
    /AHK|排除1|排除2|5x|倍率|剩余流量|过期|回国|群|官网|客服|订阅|流量|套餐|到期|Expire|Traffic|频道|邀请|TG|测试|Test/i;

  const regionDefs = [
    {
      name: '香港',
      type: 'url-test',
      hidden: true,
      filter: '(?i)(?:港|香港|🇭🇰|\\bHK\\b|\\bHKG\\b|Hong\\s*Kong)',
      regex: /(?:港|香港|🇭🇰|\bHK\b|\bHKG\b|Hong\s*Kong)/i,
      icon: 'https://cdn.jsdelivr.net/gh/Koolson/Qure/IconSet/Color/Hong_Kong.png',
    },
    {
      name: '台湾',
      type: 'url-test',
      hidden: true,
      filter: '(?i)(?:台|臺|台湾|台灣|🇹🇼|\\bTW\\b|\\bTWN\\b|\\bTaiwan\\b|\\bTaipei\\b|\\bTPE\\b|\\bTSA\\b|\\bKHH\\b)',
      regex: /(?:台|臺|台湾|台灣|🇹🇼|\bTW\b|\bTWN\b|\bTaiwan\b|\bTaipei\b|\bTPE\b|\bTSA\b|\bKHH\b)/i,
      icon: 'https://cdn.jsdelivr.net/gh/Koolson/Qure/IconSet/Color/Taiwan.png',
    },
    {
      name: '日本',
      type: 'url-test',
      hidden: true,
      filter: '(?i)(?:日|日本|东京|大阪|🇯🇵|\\bJP\\b|\\bJPN\\b|\\bJapan\\b|\\bTokyo\\b|\\bOsaka\\b|\\bNRT\\b|\\bHND\\b|\\bKIX\\b|\\bCTS\\b|\\bFUK\\b)',
      regex: /(?:日|日本|东京|大阪|🇯🇵|\bJP\b|\bJPN\b|\bJapan\b|\bTokyo\b|\bOsaka\b|\bNRT\b|\bHND\b|\bKIX\b|\bCTS\b|\bFUK\b)/i,
      icon: 'https://cdn.jsdelivr.net/gh/Koolson/Qure/IconSet/Color/Japan.png',
    },
    {
      name: '新加坡',
      type: 'url-test',
      hidden: true,
      filter: '(?i)(?:坡|新加坡|狮城|🇸🇬|\\bSG\\b|\\bSGP\\b|\\bSIN\\b|\\bXSP\\b|Singapore)',
      regex: /(?:坡|新加坡|狮城|🇸🇬|\bSG\b|\bSGP\b|\bSIN\b|\bXSP\b|Singapore)/i,
      icon: 'https://cdn.jsdelivr.net/gh/Koolson/Qure/IconSet/Color/Singapore.png',
    },
    {
      name: '韩国',
      type: 'url-test',
      hidden: true,
      filter: '(?i)(?:韩|韓|韩国|韓國|首尔|首爾|🇰🇷|\\bKR\\b|\\bKOR\\b|\\bKorea\\b|\\bSeoul\\b|\\bICN\\b)',
      regex: /(?:韩|韓|韩国|韓國|首尔|首爾|🇰🇷|\bKR\b|\bKOR\b|\bKorea\b|\bSeoul\b|\bICN\b)/i,
      icon: 'https://cdn.jsdelivr.net/gh/Koolson/Qure/IconSet/Color/Korea.png',
    },
    {
      name: '美国',
      type: 'select',
      hidden: false,
      filter: '(?i)(?:美国|美國|美东|美東|美西|美中|美南|美港|美日|中美|美专|美專|🇺🇸|\\bUS\\b|\\bUSA\\b|\\bUnited\\s*States\\b|\\bAmerica\\b|\\bSJC\\b|\\bJFK\\b|\\bLAX\\b|\\bORD\\b|\\bSFO\\b|\\bSEA\\b|\\bIAD\\b|\\bEWR\\b)',
      regex: /(?:美国|美國|美东|美東|美西|美中|美南|美港|美日|中美|美专|美專|🇺🇸|\bUS\b|\bUSA\b|\bUnited\s*States\b|\bAmerica\b|\bSJC\b|\bJFK\b|\bLAX\b|\bORD\b|\bSFO\b|\bSEA\b|\bIAD\b|\bEWR\b)/i,
      icon: 'https://cdn.jsdelivr.net/gh/Koolson/Qure/IconSet/Color/United_States.png',
    },
  ];

  const allProxyNames = Array.isArray(config.proxies)
    ? config.proxies
        .map((p) => (p && typeof p.name === 'string' ? p.name : ''))
        .filter((name) => name && !globalExclude.test(name))
    : [];

  const matchedRegions = regionDefs.filter((region) =>
    allProxyNames.some((name) => region.regex.test(name))
  );
  const isSingleMode = matchedRegions.length <= 1;

  let proxyGroups = [];

  if (isSingleMode) {
    proxyGroups = [
      {
        name: 'Proxy',
        type: 'select',
        'include-all': true,
        'exclude-filter': globalExcludeStr,
        icon: 'https://cdn.jsdelivr.net/gh/Koolson/Qure/IconSet/Color/Rocket.png',
      },
    ];
  } else {
    const activeRegionNames = new Set(matchedRegions.map((r) => r.name));
    const regionGroups = matchedRegions.map((region) =>
      region.type === 'url-test'
        ? {
            name: region.name,
            type: 'url-test',
            interval: 300,
            tolerance: 50,
            lazy: true,
            url: 'https://www.gstatic.com/generate_204',
            'empty-fallback': 'REJECT',
            hidden: region.hidden,
            'include-all': true,
            'max-failed-times': 3,
            filter: region.filter,
            'exclude-filter': globalExcludeStr,
            icon: region.icon,
          }
        : {
            name: region.name,
            type: 'select',
            hidden: region.hidden,
            'include-all': true,
            filter: region.filter,
            'exclude-filter': globalExcludeStr,
            icon: region.icon,
          }
    );

    const fallbackRegions = ['香港', '新加坡', '日本', '台湾', '美国'].filter((name) =>
      activeRegionNames.has(name)
    );
    const hasFallback = fallbackRegions.length > 0;

    const isAvailableTarget = (name) => {
      if (name === 'DIRECT' || name === 'REJECT') return true;
      if (name === 'Fallback') return hasFallback;
      return activeRegionNames.has(name);
    };

    const buildSelectGroup = (name, candidates, icon) => {
      const proxies = candidates.filter(isAvailableTarget);
      return {
        name,
        type: 'select',
        proxies: proxies.length > 0 ? proxies : ['DIRECT'],
        icon,
      };
    };

    proxyGroups = [
      buildSelectGroup(
        'Proxy',
        ['Fallback', '香港', '台湾', '日本', '新加坡', '美国', '韩国', 'DIRECT'],
        'https://cdn.jsdelivr.net/gh/Koolson/Qure/IconSet/Color/Rocket.png'
      ),
      buildSelectGroup(
        'Google',
        ['美国', '香港', '台湾', '日本', '新加坡', '韩国'],
        'https://cdn.jsdelivr.net/gh/Koolson/Qure/IconSet/Color/Google_Search.png'
      ),
      buildSelectGroup(
        'AI',
        ['美国', '新加坡', '日本', '香港', '台湾'],
        'https://cdn.jsdelivr.net/gh/Koolson/Qure/IconSet/Color/AI.png'
      ),
      buildSelectGroup(
        'Games',
        ['香港', '台湾', '日本', '新加坡', '美国', 'DIRECT'],
        'https://cdn.jsdelivr.net/gh/Koolson/Qure/IconSet/Color/Steam.png'
      ),
      buildSelectGroup(
        'GitHub',
        ['香港', '台湾', '日本', '新加坡', '美国', '韩国'],
        'https://cdn.jsdelivr.net/gh/Koolson/Qure/IconSet/Color/GitHub.png'
      ),
      buildSelectGroup(
        'Telegram',
        ['香港', '台湾', '日本', '新加坡', '美国', '韩国'],
        'https://cdn.jsdelivr.net/gh/Koolson/Qure/IconSet/Color/Telegram.png'
      ),
    ];

    if (hasFallback) {
      proxyGroups.push({
        name: 'Fallback',
        type: 'fallback',
        url: 'https://www.gstatic.com/generate_204',
        interval: 300,
        hidden: true,
        proxies: fallbackRegions,
        icon: 'https://cdn.jsdelivr.net/gh/Koolson/Qure/IconSet/Color/ULB.png',
      });
    }

    proxyGroups.push(...regionGroups);
    proxyGroups.push({
      name: 'ALL',
      type: 'select',
      'include-all': true,
      'exclude-filter': globalExcludeStr,
      icon: 'https://cdn.jsdelivr.net/gh/Koolson/Qure/IconSet/Color/Global.png',
    });
  }

  const target = (groupName) => (isSingleMode ? 'Proxy' : groupName);

  const behaviorDN = (url) => ({
    type: 'http',
    behavior: 'domain',
    format: 'mrs',
    interval: 86400,
    url,
  });

  const behaviorIP = (url) => ({
    type: 'http',
    behavior: 'ipcidr',
    format: 'mrs',
    interval: 86400,
    url,
  });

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
      'default-nameserver': [
        'https://1.1.1.1/dns-query',
        'https://8.8.8.8/dns-query',
        'https://223.5.5.5/dns-query',
      ],
      nameserver: [
        'https://cloudflare-dns.com/dns-query',
        'https://dns.google/dns-query',
        'https://dns.alidns.com/dns-query',
        'https://doh.pub/dns-query',
      ],
      'nameserver-policy': {
        '+.msftconnecttest.com': 'system://',
        '+.msftncsi.com': 'system://',
        '+.huazhu.com': 'system://',
      },
      'proxy-server-nameserver': [
        'https://cloudflare-dns.com/dns-query',
        'https://dns.google/dns-query',
        'https://223.5.5.5/dns-query',
        'https://dns.alidns.com/dns-query',
        'https://doh.pub/dns-query',
      ],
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
      Tracking: behaviorDN('https://github.com/666OS/rules/raw/release/mihomo/domain/Tracking.mrs'),
      Advertising: behaviorDN('https://github.com/666OS/rules/raw/release/mihomo/domain/Advertising.mrs'),
      Direct: behaviorDN('https://github.com/666OS/rules/raw/release/mihomo/domain/Direct.mrs'),
      Private: behaviorDN('https://fastly.jsdelivr.net/gh/appshubcc/bett-rules@meta/geo/geosite/private.mrs'),
      Download: behaviorDN('https://github.com/666OS/rules/raw/release/mihomo/domain/Download.mrs'),
      Fakeip_filter: behaviorDN('https://fastly.jsdelivr.net/gh/appshubcc/bett-rules@meta/geo/geosite/fakeip-filter.mrs'),
      Ai: behaviorDN('https://fastly.jsdelivr.net/gh/appshubcc/bett-rules@meta/geo/geosite/category-ai-!cn.mrs'),
      Github: behaviorDN('https://github.com/666OS/rules/raw/release/mihomo/domain/GitHub.mrs'),
      Telegram: behaviorDN('https://github.com/666OS/rules/raw/release/mihomo/domain/Telegram.mrs'),
      Steamcn: behaviorDN('https://github.com/Jarv1s0/RuleList/raw/release/rules/SteamCN.mrs'),
      Games: behaviorDN('https://fastly.jsdelivr.net/gh/appshubcc/bett-rules@meta/geo/geosite/category-games@cn.mrs'),
      Applecn: behaviorDN('https://github.com/666OS/rules/raw/release/mihomo/domain/AppleCN.mrs'),
      Googlecn: behaviorDN('https://github.com/DustinWin/ruleset_geodata/releases/download/mihomo-ruleset/google-cn.mrs'),
      Google: behaviorDN('https://github.com/666OS/rules/raw/release/mihomo/domain/Google.mrs'),
      Microsoftcn: behaviorDN('https://github.com/DustinWin/ruleset_geodata/releases/download/mihomo-ruleset/microsoft-cn.mrs'),
      Gfw: behaviorDN('https://github.com/DustinWin/ruleset_geodata/releases/download/mihomo-ruleset/gfw.mrs'),
      Proxy: behaviorDN('https://github.com/666OS/rules/raw/release/mihomo/domain/Proxy.mrs'),
      China: behaviorDN('https://github.com/666OS/rules/raw/release/mihomo/domain/China.mrs'),
      Privateip: behaviorIP('https://github.com/666OS/rules/raw/release/mihomo/ip/Private.mrs'),
      Aiip: behaviorIP('https://github.com/666OS/rules/raw/release/mihomo/ip/AI.mrs'),
      Telegramip: behaviorIP('https://github.com/666OS/rules/raw/release/mihomo/ip/Telegram.mrs'),
      Googleip: behaviorIP('https://github.com/666OS/rules/raw/release/mihomo/ip/Google.mrs'),
      Proxyip: behaviorIP('https://github.com/666OS/rules/raw/release/mihomo/ip/Proxy.mrs'),
      Chinaip: behaviorIP('https://github.com/666OS/rules/raw/release/mihomo/ip/China.mrs'),
    },
    rules: [
      'DOMAIN-SUFFIX,msftconnecttest.com,DIRECT',
      'DOMAIN-SUFFIX,msftncsi.com,DIRECT',
      'DOMAIN-SUFFIX,huazhu.com,DIRECT',
      'DOMAIN-KEYWORD,1ytsub,DIRECT',
      'DOMAIN-KEYWORD,jarv1s,Proxy',
      'PROCESS-NAME,dota2.exe,DIRECT',
      'PROCESS-NAME,language_server_windows_x64.exe,Proxy',
      'PROCESS-NAME,Antigravity.exe,Proxy',
      'RULE-SET,Tracking,REJECT',
      'RULE-SET,Advertising,REJECT',
      'RULE-SET,Private,DIRECT',
      'RULE-SET,Direct,DIRECT',
      'RULE-SET,Steamcn,DIRECT',
      'RULE-SET,Download,DIRECT',
      'RULE-SET,Applecn,DIRECT',
      'RULE-SET,Microsoftcn,DIRECT',
      `RULE-SET,Ai,${target('AI')}`,
      `RULE-SET,Github,${target('GitHub')}`,
      `RULE-SET,Telegram,${target('Telegram')}`,
      `RULE-SET,Games,${target('Games')}`,
      'RULE-SET,Googlecn,DIRECT',
      `RULE-SET,Google,${target('Google')}`,
      'RULE-SET,Gfw,Proxy',
      'RULE-SET,Proxy,Proxy',
      'RULE-SET,China,DIRECT',
      'RULE-SET,Privateip,DIRECT,no-resolve',
      `RULE-SET,Aiip,${target('AI')},no-resolve`,
      `RULE-SET,Telegramip,${target('Telegram')},no-resolve`,
      `RULE-SET,Googleip,${target('Google')},no-resolve`,
      'RULE-SET,Proxyip,Proxy,no-resolve',
      'RULE-SET,Chinaip,DIRECT,no-resolve',
      'MATCH,Proxy',
    ],
  });

  return config;
}