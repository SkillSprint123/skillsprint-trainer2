import { mount } from './index'

const container = document.getElementById('root')

if (!container) {
  throw new Error('Trainer root element is missing')
}

mount(container, {
  basePath: '/',
  apiBaseUrl: '/api',
  user: null,
  navigate: (path) => window.location.assign(path),
})
