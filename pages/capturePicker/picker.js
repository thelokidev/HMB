const picker = document.getElementById('picker')
const sources = document.getElementById('sources')
const audioOption = document.getElementById('audio-option')
const audio = document.getElementById('audio')
const audioLabel = document.getElementById('audio-label')
const share = document.getElementById('share')

window.displayPicker.getData().then(data => {
  if (!data) return window.displayPicker.close(null)
  document.getElementById('origin').textContent = data.origin
  for (const option of data.options) {
    const label = document.createElement('label')
    label.className = 'source'
    const radio = document.createElement('input')
    radio.type = 'radio'
    radio.name = 'source'
    radio.value = option.id
    const text = document.createElement('span')
    const name = document.createElement('strong')
    name.textContent = option.label
    const detail = document.createElement('small')
    detail.textContent = option.detail
    text.append(name, detail)
    label.append(radio, text)
    sources.append(label)
    radio.addEventListener('change', () => {
      audio.checked = false
      audioOption.hidden = !option.audio
      audioLabel.textContent = option.audio || ''
      share.disabled = false
    })
  }
}).catch(() => window.displayPicker.close(null))

document.getElementById('cancel').addEventListener('click', () => window.displayPicker.close(null))
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') window.displayPicker.close(null)
})
picker.addEventListener('submit', event => {
  event.preventDefault()
  const source = picker.querySelector('input[name="source"]:checked')
  if (source) window.displayPicker.close({ id: source.value, audio: !audioOption.hidden && audio.checked })
})
