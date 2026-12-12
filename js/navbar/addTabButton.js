var browserUI = require('browserUI.js')

var addTabButton = document.getElementById('add-tab-button')

function initialize () {
  addTabButton.addEventListener('click', function () {
    browserUI.addTab(undefined, { enterEditMode: false })
  })
}

module.exports = { initialize }
