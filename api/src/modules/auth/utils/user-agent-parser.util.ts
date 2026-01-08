interface ParsedUserAgent {
  device: string;
  browser: string;
  os: string;
}

export function parseUserAgent(userAgent?: string): ParsedUserAgent {
  if (!userAgent) {
    return { device: 'Unknown', browser: 'Unknown', os: 'Unknown' };
  }

  return {
    device: detectDevice(userAgent),
    browser: detectBrowser(userAgent),
    os: detectOS(userAgent),
  };
}

function detectBrowser(ua: string): string {
  if (ua.includes('Edg/')) {
    const match = ua.match(/Edg\/([\d.]+)/);
    return `Edge ${match?.[1] ?? ''}`.trim();
  }
  if (ua.includes('OPR/') || ua.includes('Opera/')) {
    const match = ua.match(/(?:OPR|Opera)\/([\d.]+)/);
    return `Opera ${match?.[1] ?? ''}`.trim();
  }
  if (ua.includes('Chrome/') && !ua.includes('Chromium/')) {
    const match = ua.match(/Chrome\/([\d.]+)/);
    return `Chrome ${match?.[1] ?? ''}`.trim();
  }
  if (ua.includes('Safari/') && !ua.includes('Chrome/')) {
    const match = ua.match(/Version\/([\d.]+)/);
    return `Safari ${match?.[1] ?? ''}`.trim();
  }
  if (ua.includes('Firefox/')) {
    const match = ua.match(/Firefox\/([\d.]+)/);
    return `Firefox ${match?.[1] ?? ''}`.trim();
  }
  return 'Unknown';
}

function detectOS(ua: string): string {
  if (ua.includes('Windows NT 10')) return 'Windows 10/11';
  if (ua.includes('Windows NT 6.3')) return 'Windows 8.1';
  if (ua.includes('Windows NT 6.2')) return 'Windows 8';
  if (ua.includes('Windows NT 6.1')) return 'Windows 7';
  if (ua.includes('Windows')) return 'Windows';

  if (ua.includes('Mac OS X')) {
    const match = ua.match(/Mac OS X ([\d_]+)/);
    if (match) {
      return `macOS ${match[1].replace(/_/g, '.')}`;
    }
    return 'macOS';
  }

  if (ua.includes('iPhone')) return 'iOS';
  if (ua.includes('iPad')) return 'iPadOS';
  if (ua.includes('Android')) {
    const match = ua.match(/Android ([\d.]+)/);
    return `Android ${match?.[1] ?? ''}`.trim();
  }

  if (ua.includes('Linux')) return 'Linux';
  if (ua.includes('CrOS')) return 'Chrome OS';

  return 'Unknown';
}

function detectDevice(ua: string): string {
  if (/Mobile|Android.*Mobile|iPhone|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua)) {
    return 'Mobile';
  }
  if (/iPad|Android(?!.*Mobile)|Tablet/i.test(ua)) {
    return 'Tablet';
  }
  return 'Desktop';
}
