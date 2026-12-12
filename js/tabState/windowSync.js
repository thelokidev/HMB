const browserUI = require('browserUI.js')

const queuedChanges = []
let ready = false
let pendingEvents = []
let syncTimeout = null

function selectEmptyTask () {
  const candidates = tasks.filter(task => task.tabs.isEmpty() && !task.selectedInWindow && !task.name)
  candidates.sort((a, b) => tasks.getLastActivity(b.id) - tasks.getLastActivity(a.id))
  if (candidates.length) {
    browserUI.switchToTask(candidates[0].id)
  } else {
    browserUI.addTask({ enterEditMode: false })
  }
}

function applyEvent (event, sourceWindowId) {
  const [type, id, value, detail, taskId] = event
  switch (type) {
    case 'task-added':
      if (!tasks.get(id)) tasks.add(value, detail, false)
      break
    case 'task-selected':
      if (tasks.get(id)) tasks.setSelected(id, false, sourceWindowId)
      break
    case 'task-destroyed':
      tasks.destroy(id, false)
      break
    case 'task-updated':
      if (tasks.get(id)) tasks.update(id, { [value]: detail }, false)
      break
    case 'tab-added': {
      const taskTabs = tasks.get(taskId)?.tabs
      if (taskTabs && !taskTabs.has(id)) taskTabs.add(value, detail, false)
      break
    }
    case 'tab-updated': {
      const taskTabs = tasks.get(taskId)?.tabs
      if (taskTabs?.has(id)) taskTabs.update(id, { [value]: detail }, false)
      break
    }
    case 'tab-selected': {
      const taskTabs = tasks.get(value)?.tabs
      if (taskTabs?.has(id)) taskTabs.setSelected(id, false)
      break
    }
    case 'tab-destroyed':
      tasks.get(value)?.tabs.destroy(id, false)
      break
    case 'tab-splice':
      tasks.get(id)?.tabs.spliceNoEmit(...event.slice(2))
      break
  }
}

function receiveEvents ({ sourceWindowId, events }) {
  const priorTask = tasks.getSelected()
  const priorTabs = priorTask?.tabs.get().map(tab => tab.id)
  const priorTab = priorTask?.tabs.getSelected()

  for (const event of events) applyEvent(event, sourceWindowId)

  const current = tasks.getSelected()
  if (!current) {
    selectEmptyTask()
  } else if (!current.tabs.getSelected() || current.tabs.getSelected() !== priorTab ||
    current.tabs.count() !== priorTabs?.length || current.tabs.get().some((tab, index) => tab.id !== priorTabs?.[index])) {
    browserUI.switchToTask(current.id)
  }
  tasks.emit('state-sync-change')
}

function receiveWindowClosed (id) {
  tasks.forEach(task => {
    if (task.selectedInWindow === id) tasks.update(task.id, { selectedInWindow: null }, false)
  })
  tasks.emit('state-sync-change')
}

function runWhenReady (callback, data) {
  if (ready) callback(data)
  else queuedChanges.push([callback, data])
}

function finishRestore () {
  ready = true
  for (const [callback, data] of queuedChanges.splice(0)) callback(data)
}

function initialize () {
  tasks.on('*', function (...data) {
    if (data[0] === 'state-sync-change') return
    pendingEvents.push(data)
    if (syncTimeout === null) {
      syncTimeout = setTimeout(function () {
        ipc.send('tab-state-change', pendingEvents)
        pendingEvents = []
        syncTimeout = null
      }, 0)
    }
  })

  ipc.on('tab-state-change-receive', (_e, data) => runWhenReady(receiveEvents, data))
  ipc.on('tab-state-window-closed', (_e, id) => runWhenReady(receiveWindowClosed, id))
}

module.exports = { initialize, finishRestore, selectEmptyTask }
