export interface AppConfig {
  links: {
    aboutUrl: string
    helpUrl: string
    homepageUrl: string
  }
  copyright: {
    year: number
    owner: string
  }
}

export const APP_CONFIG: AppConfig = {
  links: {
    aboutUrl: 'https://www.marcel.im/about',
    helpUrl: 'https://www.marcel.im/help',
    homepageUrl: 'https://www.marcel.im',
  },
  copyright: {
    year: 2026,
    owner: 'Marcel van den Bosch',
  },
}
