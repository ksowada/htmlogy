import Model from '../../../logic/Model/Model.js'
import Obj from '../../../logic/Obj/Obj.js'
import Html from '../../Html/Html.js'
import Arr from '../../../logic/Arr/Arr.js'
import HtmlState from '../../HtmlState/HtmlState.js'
import Numbers from '../../../logic/Numbers/Numbers.js'
import Int from '../../../logic/Int/Int.js'
import Float from '../../../logic/Float/Float.js'
import Str from '../../../logic/Str/Str.js'

/**
 * @typedef InputVar~props common ways to address HTMLElement in DOM, choose only 1 of those, parameter; all attributes of Html are directly inherited @see {@link Html~createarg}
 * @prop {string} [listen] dom event to change model , f.e. change,input,...
 * @prop {Function} [callback] called after set at onChange with parameter(val)
 * @property {boolean} [resize] resize input to containing text
 * @property {object} [states] supply Html create arg array @see {@link HtmlState~props}, implemented for kind:bit
 * @property {number} [max] maximum value to bound
 * @property {number} [min] minimum value to bound
 * @property {string} [storeEn] f.e. write: prohibit store and disable models listener, default is true
 * @property {object} [tooltip] optional object containing Html args @see {@link Html~createarg}, you may find it in .html.tooltip for access and manipulation, and there is function set(val) implemented
 * @property {any[]} [vals] default values, for list items as select option
 * @property {any} [val] default value, when no storage value is available
 * @property {string} [label] label for input, or button, (distinct from val, which is the val of this)
 * @property {string} [kind] kind of element, important for dom(), also used as CSS-class, if not given it is adapted to .val attribute or defaults to text
 * @property {boolean} [emptyElement] for select, insert an empty element for invalid select
 *
 * supported:
 * - text
 * - int
 * - float
 * - currency
 * - range
 * - select (use val for selected and vals for items)
 * - evt
 * - bit use states
 */
/**
 * @class InputVar
 * @augments Model
 * represents a variable
 * - multiple DOM implementations are available
 * - extends Model
 *   - Storage (with initial,load,save) as extends Model
 *   - multiple events can be triggered on change
 * - direct access to value through get and set of 'val'
 * - read only or read-write text-fields
 * - Buttons with edge (simple) or state (toggle)
 * - min, max handling
 */
class InputVar extends Model {
	static typeIsNumber = kind => (kind==='int' || kind==='float' || kind==='currency' || kind==='range')
	static kindGuess = props => {
		if (props.kind) return props.kind
		if (Int.is(props.val)) return 'int'
		if (Float.is(props.val)) return 'float'
		if (Str.is(props.val)) return 'text'
		if (Arr.is(props.val)) return 'select'
		return 'text'
	}
	static valueMinSize_ch = 8
	static valueMaxSize_ch = 55
	/**
	 * a variable (described by props) get initialized, so it can be mounted multiple times in DOM later, it use Html-Instances
	 * @param {InputVar~props} [props={}] parameter; all attributes of Html are directly inherited @see {@link Html~createarg}
	 * @param {InputInfo} [infoVar] main InputInfo that composes this InputVar for callback at value change
	 * @param {any} ids (f.e. Storage)
	 */
	constructor(props={},infoVar,...ids) {
		const val = props.val?props.val:InputVar.typeIsNumber(props.kind)?0:''
		const storeEn = (props.storeEn!==undefined)?props.storeEn:!(props.kind && props.kind==='btn') // true is default, but props.kind=btn

		super(val,ids,storeEn) // Model stores val, only access it after that with this.val

		this.infoVar = infoVar // store main InputInfo, for changes on it, f.e. in callback

		this.props = Obj.copy(props) // Obj.defaults(props,{kind:InputVar.kindGuess(props)})

		/**
		 * DOM implementations of this
		 * @type {Html}
		 */
		this.html = undefined

		/**
		 * optional field when HtmlState is used
		 * @type {HtmlSelect[]}
		 */
		this.states = []
	}
	/**
	 * get actual value
	 * @returns {any}	actual value
	 */
	get val() { return super.val }
	/**
	 * set actual value
	 * @param {any} val	actual value
	 */
	set val(val) { // TODO have to use
		this.set(val)
	}
	/**
	 * set actual value, with prevent for some trigger type
	 *
	 * at kind=select: you have to dom before set, or set data at dom
	 * @param {any|any[]} val	actual value
	 * - for list items: array is for setting list items, primitive is for setting selected
	 * @param {Model~setOptions} [setOpts] options to set Model, concern store & listeners
	 */
	set(val,setOpts={}) {
		let valIntern = val
		if (InputVar.typeIsNumber(this.props.kind)) valIntern = Number.parseFloat(val)
		valIntern = this.checkBound(valIntern)
		if (this.props.kind==='select') {
			if (Arr.is(valIntern)) {
				this.setDom(valIntern)
				const preVal = this.val
				if (preVal && this.html) this.html.el.value = preVal
				const setVal = this.html ? this.html.el.value : preVal
				super.set(setVal,undefined,setOpts)
			} else {
				super.set(valIntern,undefined,setOpts)
				this.setDom(valIntern)
			}
		} else {
			super.set(valIntern,undefined,setOpts)
			this.setDom(valIntern)
		}

		if (this.states && this.states.length) {
			this.states.forEach(state => state.set_state_ix(valIntern))
		}
	}
	/**
	 * creates Html (may be included in additional element) for InputVar and attach it to parent-Html
	 *
	 * may be called multiple times
	 * @param {Html} parentHtml Html to attach to
	 * @param {InputVar~props} propsAdd properties to add to element and remember this for next dom() calls, exclude val, val comes from Model
	 * @returns {InputVar} this for chaining dom when wished
	 * @throws {Error} if kind is not implemented
	 */
	dom(parentHtml,propsAdd={}) {
		const props = Html.mergeDatas(this.props,propsAdd)
		if (props.kind) this.props.kind = props.kind
		if (props.callback) this.props.callback = props.callback
		if (props.tooltip) this.props.tooltip = props.tooltip

		// first set val, for every mode
		let val = (this.val !== undefined && this.val !== '') ? this.val : props.val
		if (val !== undefined && val !== '') {
			if (props.kind==='bit') {
				this.set(Boolean(val),{prevent:'all'})
			} else {
				this.set(val,{prevent:'all'})
			}
		}
		// prepare html arg
		const arg = Obj.filter(props,Html.ARGS) // use all props that are included in Html
		let myHtml = null

		this.setArg(props,arg)

		let workHtml = null
		let tooltip = undefined
		if (props.tooltip) {
			const tooltipArg = Html.mergeDatas({html:'div',css:'tooltip'},props.tooltip,{atts:{'data-tip':props.tooltip.val}})
			/** here you have the Html of tooltip, if requested */
			delete tooltipArg.val
			tooltip = workHtml = parentHtml.add(tooltipArg)
		} else {
			workHtml = parentHtml
		}

		// create html according to kind
		// evt (button)
		if (props.kind==='evt'||props.kind==='bit') {
			const argBtn = Obj.omit(arg,'val')
			const btnVal = this.val !== undefined ? this.val : props.val
			myHtml = workHtml.add(Html.mergeDatas(argBtn,{html:'button',atts:{'value':btnVal}})) // val is overwritten because of val
			if (props.icon) myHtml.add({h:`<img class="inline" src=${props.icon} />`})
			if (props.label) myHtml.add({h:`<span>${props.label}</span>`})

			if (props.kind==='bit') {
				if (this.val===undefined || this.val==='') this.val = false
				if(props.states!==undefined) {
					this.states.push(new HtmlState(myHtml,{state_item_arg:props.states,state:this.val}))
				}
			}
		} else {
			// add surrounding things as icon and label for input or select
			if (props.icon || props.label) {
				if (!props.tooltip) workHtml = workHtml.add({}) // if no surrounding div is done
				if (props.icon) workHtml.add({h:`<img class="inline" src=${props.icon} />`})
				if (props.label) workHtml.add({h:`<span class="label">${props.label}</span>`})
			}
		}
		if (props.kind==='select') {
			myHtml = workHtml.add(Html.mergeDatas(arg,{html:'select',val:this.val}))

			// if vals are defined, build list as set <select>/<option>
			if (props.vals) {
				if (props.emptyElement) {
					myHtml.add({html:'option',val:''})
				}
				props.vals.forEach(valItem => {
					myHtml.add({html:'option',val:valItem})
				})

				// set <select value="">
				if (this.val) {
					myHtml.el.value = this.val
				} else {
					this.val = myHtml.el.value
				}
			}
		} else if (props.kind==='int'||props.kind==='float'|| props.kind==='currency'|| props.kind==='text') {
			const kind = (props.kind==='int'||props.kind==='float')?'number':'text'
			val = this.val
			if (kind==='currency') val = val.toLocaleString(undefined,{style: 'currency',currency: 'EUR'})
			const argType = {html:'input',atts:{type:kind},val}
			myHtml = workHtml.add(Html.mergeDatas(arg,argType,{html:'input',css:'input input-bordered'}))
		} else if (props.kind==='textarea') {
			myHtml = workHtml.add(Html.mergeDatas(arg,{html:'textarea',css:'textarea'}))
		}
		// other not implmented kind will be handled direct as <input type>
		if (!myHtml) myHtml = workHtml.add(Html.mergeDatas(arg,{html:'input',val:this.val,atts:{type:props.kind},css:props.kind}))

		// attach events
		let eventType = ''
		switch (props.kind) {
		case 'evt':
		case 'bit': eventType='click'; break
		case 'range': eventType='input'; break
		case 'select': eventType='change'; break
		default: eventType='input'; break
		}
		if (props.kind !== 'select' && props.kind !== 'evt' && props.kind !== 'bit') {
			eventType = props.listen ? props.listen : eventType
		}
		const evts = {}
		evts[eventType] = this.onChange.bind(this)
		if (props.kind === 'select') {
			evts['input'] = this.onChange.bind(this)
		}
		myHtml.append({evts})

		// attach optional tooltip to Html object
		if (tooltip) {
			myHtml.tooltip = tooltip
			myHtml.tooltip.set = val => myHtml.tooltip.change({atts:{'data-tip':val}})
		}

		if (props.resize) {
			this.onTrig(undefined,this.resize.bind(this))
		}

		/** the generated Html attached here */
		// remember dom implementation, ⚠️ forget propsAdd
		this.html = myHtml

		// this.props = props // remember kind and other props // dont do that, it will affect data of initialization
		return this
	}
	/**
	 * sets the properties of the input variable at all DOM implementations
	 * this is called from top-level
	 * @param {object} props - properties to set
	 */
	change(props) { // TODO max and min @range shall limit value and set atts, but how???
		/** merges this properties with the current properties */
		Html.mergeModDatas(this.props,props)

		/** filters the properties that are used for the html element */
		const arg = Obj.filter(props,Html.ARGS)

		// props that are args, keep them for bound checks the vars as props
		this.setArg(props,arg)

		if (arg.val!==undefined) {
			arg.val = this.checkBound(arg.val)
			this.val = arg.val
		}

		/** changes the html element with the filtered properties */
		if (this.html) this.html.change(arg)
		// eslint-disable-next-line no-self-assign
		this.val = this.val // call set val for boundcheck
	}
	/**
	 * This function is called when the value of the input element changes.
	 * It checks if the value is an integer or a float, and if so, it ensures that it is within the specified minimum and maximum values.
	 * If the value is outside the specified range, it is adjusted to the nearest value within the range.
	 * The adjusted value is then stored in the model and in the local storage.
	 * @param {Event} event to identify the event targets value
	 */
	onChange(event) {
		event.stopPropagation()
		const target = event.currentTarget || event.target
		let val = target ? target.value : undefined
		if (this.props.kind==='int'||this.props.kind==='float') {
			if (this.props.kind==='int') val = Number.parseInt(val)
			if (this.props.kind==='float') val = Number.parseFloat(val)
			const valBound = this.checkBound(val,this.props)
			if (val!==valBound && target) target.value = valBound
			val = valBound
		} else if (this.props.kind === 'bit') {
			val = !this.val
		}
		if (this.props.kind === 'evt') {
			this.changed() // trigger listeners
		} else if (val !== undefined) {
			this.val = val
		}
		if (this.props.callback) {
			const callbackVal = this.props.callback(val)
			if (callbackVal!==undefined && this.infoVar) this.infoVar.set(callbackVal)
		}
	}
	/**
	 * sets the value of the DOM element, if already existing
	 * @param {any} [val] a value to set in DOM element, default is value of Model, as Model calls it without parameter
	 * @private
	 */
	setDom(val=this.val) {
		if (this.html) {
			if (this.props.kind === 'select' && Arr.is(val)) {
				this.html.removeChilds()
				if (this.props.emptyElement) {
					this.html.add({html:'option',val:''})
				}
				val.forEach(valItem => {
					this.html.add({html:'option',val:valItem})
				})
			} else {
				this.html.el.value = val
				if (this.props.kind === 'bit' || this.props.kind === 'evt' || (this.html.el && this.html.el.tagName === 'BUTTON')) {
					this.html.el.setAttribute('value', val)
				}
			}
		}
	}
	/**
	 * props that are also args, are setted in arg
	 * @param {object} props props containing arguments for Html
	 * @param {object} arg Html.arg
	 * @private
	 */
	setArg(props,arg) {
		if (props.min!==undefined) Obj.put(arg,['atts','min'],props.min)
		if (props.max!==undefined) Obj.put(arg,['atts','max'],props.max)
	}
	/**
	 * sets the disabled state of the input variable at all DOM implementations
	 * this is called from top-level
	 * @param {boolean} deactivate - true to disable, false to enable
	 * @param {Html} [html] when given change this
	 */
	set_disabled(deactivate,html) {
		// eslint-disable-next-line jsdoc/require-param
		/** change 1 Html */
		const disable = (_deactivate,_html) => {
			if (!_html) return
			if (_deactivate) {
				_html.change({atts:{disabled:'true'}})
			} else {
				_html.remove({atts:{disabled:'true'}})
			}
		}
		if (html) {
			disable(deactivate,html)
		} else if (this.html) {
			disable(deactivate,this.html)
		}
	}
	/**
	 * checks value against min and max values, if val is NaN, returns ''
	 * @param {number} val original value
	 * @returns {number} bounded value, or empty string if val is NaN
	 * @private
	 */
	checkBound(val) {
		if (Number.isNaN(val)) return ''
		let valNew = val
		if (this.props.min!==undefined && valNew < this.props.min) valNew = this.props.min
		if (this.props.max!==undefined && valNew > this.props.max) valNew = this.props.max
		return valNew
	}
	/**
	 * resizes the input field to fit the current value
	 */
	resize() {
		if (this.props.kind !== 'text') return // only for inputs
		const charCnt = this.get(this.model_name) ? this.get(this.model_name).length : 0
		if (charCnt === null) return
		this.el.style.width = Numbers.bound(2 + charCnt,this.valueMinSize_ch,this.valueMaxSize_ch) + 'ch' // some kind of broader than only char count for inner padding
	}
}
export default InputVar
