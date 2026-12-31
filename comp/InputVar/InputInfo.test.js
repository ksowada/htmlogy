/* eslint-disable no-undef */
import expect from 'expect.js'
import {create_dom} from '../../HtmlTest/Html.JSDOM.js'
import InputInfo from './InputInfo.js'
import Html from '../../Html/Html.js'

describe('InputInfo',() => {
	const myId = 'myId'
	const domContent = '<main id="'+myId+'"></main>' // will be surrounded from html/body etc

	describe('dom for select',() => {
		create_dom(domContent)
		const input = new InputInfo({kind:'select',vals:['house','mouse','touch'],css:'sel'})
		const parentHtml = new Html({parent:{id:myId},html:'div'})
		input.dom(parentHtml,{css:'someclass'})

		// have to store vars here in it, it was another content from HtmlSelectTest
		const domed = input.html

		it('value of DOM',() => {
			expect(domed.el.value).to.eql('house')
		})
		it('value of Model',() => {
			expect(input.val).to.eql('house')
		})
		it('class',() => {
			expect(domed.el.classList.contains('sel')).to.be(true)
			expect(domed.el.classList.contains('someclass')).to.be(true)
			expect(domed.el.classList.contains('InputVar')).to.be(true)
			expect(domed.el.classList.length).to.be(3)
		})
		it('outerHTML',() => {
			expect(parentHtml.el.innerHTML).to.eql('<div class="InputInfo"><select class="sel someclass InputVar"><option>house</option><option>mouse</option><option>touch</option></select></div>'
			)
		})
	})
	describe('dom for select with label',() => {
		create_dom(domContent)
		const input = new InputInfo({kind:'select',label:'choose',vals:['house','mouse','touch'],css:'sel'})
		const parentHtml = new Html({parent:{id:myId},html:'div'})
		input.dom(parentHtml,{css:'someclass'})

		// have to store vars here in it, it was another content from HtmlSelectTest
		const domed = input.html

		it('value of DOM',() => {
			expect(domed.el.value).to.eql('house')
		})
		it('value of Model',() => {
			expect(input.val).to.eql('house')
		})
		it('class',() => {
			expect(domed.el.classList.contains('sel')).to.be(true)
			expect(domed.el.classList.contains('someclass')).to.be(true)
			expect(domed.el.classList.contains('InputVar')).to.be(true)
			expect(domed.el.classList.length).to.be(3)
		})
		it('outerHTML',() => {
			expect(parentHtml.el.innerHTML).to.eql('<div class="InputInfo"><div><span class="label">choose</span><select class="sel someclass InputVar"><option>house</option><option>mouse</option><option>touch</option></select></div></div>')
		})
	})
	describe('dom for evt with label',() => {
		localStorage.clear() // all variables without ids share their stored value
		create_dom(domContent)
		const input = new InputInfo({kind:'evt',label:'reset!',change:undefined,css:'btn btn-active btn-secondary'})
		const parentHtml = new Html({parent:{id:myId},html:'div'})
		input.dom(parentHtml,{css:'someclass'})

		// have to store vars here in it, it was another content from HtmlSelectTest
		it('innerHTML',() => {
			expect(parentHtml.el.innerHTML).to.eql('<div class="InputInfo"><button class="btn btn-active btn-secondary someclass InputVar" value=""><span>reset!</span></button></div>')
		})
	})
})
