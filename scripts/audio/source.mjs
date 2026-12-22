// Reads lines out of game source without running it. Much of the dialogue is
// written where it is spoken, inside functions, and several of those modules
// need a page to load, so the gatherer parses them instead of importing them.
//
// A string expression is read as every text it can come to. Each reading
// carries the tests that had to hold (`s.name === 'Joan'`, `windsor`), so the
// speaker and the house follow the branch that says the line. What cannot be
// worked out stays in the text as {its source}.
import { readFileSync } from 'node:fs'
import { parseAst } from 'vite'

const root = new URL('../../src/', import.meta.url)
const many = 400

const children = (node) =>
  Object.values(node)
    .flat()
    .filter((v) => v && typeof v.type === 'string')

// `opaque` names functions whose result stays a gap in a template.
export function source(file, opaque = []) {
  const code = readFileSync(new URL(file, root), 'utf8')
  const tree = parseAst(code)
  const parents = new Map()
  const all = []
  ;(function walk(node) {
    all.push(node)
    for (const child of children(node)) {
      parents.set(child, node)
      walk(child)
    }
  })(tree)

  const text = (node) => code.slice(node.start, node.end)
  const isFunction = (node) => /Function/.test(node.type)
  const inside = (node, outer) => node.start >= outer.start && node.end <= outer.end
  const scopeOf = (node) => {
    let at = parents.get(node)
    while (at && !isFunction(at) && at.type !== 'BlockStatement' && at.type !== 'Program') at = parents.get(at)
    return at || tree
  }
  const named = (name) =>
    all.filter(
      (n) =>
        (n.type === 'VariableDeclarator' && n.id.name === name) ||
        (n.type === 'FunctionDeclaration' && n.id.name === name),
    )
  const holds = (pattern, name) =>
    pattern && (pattern.name === name || children(pattern).some((c) => holds(c, name)))

  // The declaration a name means where `from` stands: the nearest one in an
  // enclosing scope. A parameter or a destructured name hides what is outside.
  function find(name, from) {
    for (let at = from; at; at = parents.get(at)) {
      if (isFunction(at) && at.params.some((p) => holds(p, name))) return null
      if (at.type !== 'BlockStatement' && at.type !== 'Program' && !isFunction(at)) continue
      const found = named(name).find((d) => scopeOf(d) === at)
      if (found) return found
      const hidden = all.some(
        (n) => n.type === 'VariableDeclarator' && n.id.type !== 'Identifier' && holds(n.id, name) && scopeOf(n) === at,
      )
      if (hidden) return null
    }
    return null
  }

  // ---- Tests ----------------------------------------------------------------
  // What must hold for `test` to be true (or false): {expression: {in, not}}.
  function tests(node, truth = true, seen = new Set()) {
    if (!node || seen.has(node)) return {}
    seen.add(node)
    const only = (key, values) => ({ [key]: truth ? { in: values } : { not: values } })
    if (node.type === 'UnaryExpression' && node.operator === '!') return tests(node.argument, !truth, seen)
    if (node.type === 'LogicalExpression') {
      const a = tests(node.left, truth, seen),
        b = tests(node.right, truth, seen)
      if ((node.operator === '&&') === truth) return meet(a, b) || {}
      // Either side will do: keep only the names both allow.
      const out = {}
      for (const key in a) if (a[key].in && b[key]?.in) out[key] = { in: [...a[key].in, ...b[key].in] }
      return out
    }
    if (node.type === 'BinaryExpression' && /^[!=]==$/.test(node.operator) && node.right.type === 'Literal') {
      if (node.operator === '!==') truth = !truth
      return only(text(node.left), [node.right.value])
    }
    if (node.type === 'BinaryExpression' && node.operator === '===') return only(text(node.left), [text(node.right)])
    if (node.type === 'CallExpression' && node.callee.property?.name === 'includes') {
      const list = literal(node.callee.object)
      if (Array.isArray(list)) return only(text(node.arguments[0]), list)
    }
    if (node.type === 'Identifier') {
      const made = find(node.name, node)?.init
      if (made && /Expression$/.test(made.type) && !isFunction(made)) {
        const out = tests(made, truth, seen)
        if (Object.keys(out).length) return out
      }
      return only(node.name, [true])
    }
    return {}
  }
  function meet(a, b) {
    const out = { ...a }
    for (const [key, q] of Object.entries(b)) {
      const p = out[key]
      if (!p) {
        out[key] = q
        continue
      }
      const not = [...(p.not || []), ...(q.not || [])]
      let allowed = p.in && q.in ? p.in.filter((v) => q.in.includes(v)) : p.in || q.in
      if (allowed) {
        allowed = allowed.filter((v) => !not.includes(v))
        if (!allowed.length) return null
      }
      out[key] = { in: allowed, not }
    }
    return out
  }
  const exits = (node) =>
    node.type === 'ReturnStatement' || (node.type === 'BlockStatement' && node.body.some(exits))
  // The tests that hold wherever `node` is reached: the `if`s around it, and
  // an earlier `if (x) return` on a single name.
  function around(node) {
    let out = {}
    for (let at = node, up; (up = parents.get(at)); at = up) {
      if ((up.type === 'IfStatement' || up.type === 'ConditionalExpression') && up.test !== at)
        out = meet(out, tests(up.test, up.consequent === at)) || out
      if (up.type === 'BlockStatement')
        for (const before of up.body) {
          if (before === at) break
          const test = before.type === 'IfStatement' && !before.alternate && exits(before.consequent) && before.test
          if (test && (test.argument || test).type === 'Identifier') out = meet(out, tests(test, false)) || out
        }
    }
    return out
  }

  // ---- Strings --------------------------------------------------------------
  const whole = (t, c = {}) => ({ t, c })
  const gap = (node) => [whole('{' + text(node).replace(/\s+/g, ' ') + '}')]
  function join(a, b) {
    const out = []
    for (const x of a)
      for (const y of b) {
        const c = meet(x.c, y.c)
        if (c) out.push(whole(x.t + y.t, c))
      }
    if (out.length > many) throw new Error(file + ': too many readings of one expression')
    return out
  }
  const given = (list, c) =>
    list.flatMap((q) => {
      const both = meet(q.c, c)
      return both ? [whole(q.t, both)] : []
    })

  function returns(fn, seen) {
    if (fn.body.type !== 'BlockStatement') return strings(fn.body, seen)
    return all
      .filter((n) => n.type === 'ReturnStatement' && n.argument && inside(n, fn.body))
      .filter((n) => {
        let at = parents.get(n)
        while (!isFunction(at)) at = parents.get(at)
        return at === fn
      })
      .flatMap((n) => given(strings(n.argument, seen), around(n)))
  }

  function strings(node, seen = new Set()) {
    if (seen.has(node)) return gap(node)
    seen = new Set(seen).add(node)
    const read = (n) => strings(n, seen)
    switch (node.type) {
      case 'Literal':
        return [whole(typeof node.value === 'string' ? node.value : String(node.value ?? ''))]
      case 'TemplateLiteral':
        return node.quasis.reduce(
          (out, q, i) => join(join(out, [whole(q.value.cooked)]), i < node.expressions.length ? read(node.expressions[i]) : [whole('')]),
          [whole('')],
        )
      case 'BinaryExpression':
        return node.operator === '+' ? join(read(node.left), read(node.right)) : gap(node)
      case 'ConditionalExpression':
        return [
          ...given(read(node.consequent), tests(node.test, true)),
          ...given(read(node.alternate), tests(node.test, false)),
        ]
      case 'LogicalExpression':
        return node.operator === '&&' ? [...read(node.right), whole('')] : [...read(node.left), ...read(node.right)]
      case 'ArrayExpression':
        return node.elements.filter(Boolean).flatMap(read)
      case 'ObjectExpression':
        return node.properties.flatMap((p) => (p.value ? read(p.value) : []))
      case 'SpreadElement':
        return read(node.argument)
      case 'Identifier': {
        const d = find(node.name, node)
        if (!d) return gap(node)
        if (d.type === 'FunctionDeclaration') return gap(node)
        const values = all
          .filter((n) => n.type === 'AssignmentExpression' && n.operator === '=' && n.left.name === node.name)
          .filter((n) => find(node.name, n) === d)
          .map((n) => n.right)
        if (d.init) values.unshift(d.init)
        return values.length ? values.flatMap(read) : gap(node)
      }
      case 'MemberExpression': {
        let object = node.object
        while (object.type === 'Identifier') {
          const d = find(object.name, object)
          if (!d?.init) return gap(node)
          object = d.init
        }
        // A list chosen by a test is read as both lists.
        if (object.type === 'ArrayExpression' || (node.computed && object.type === 'ConditionalExpression'))
          return read(object)
        if (object.type !== 'ObjectExpression') return gap(node)
        const key = node.computed ? node.property.value : node.property.name
        const one = object.properties.find((p) => (p.key?.name ?? p.key?.value) === key)
        // An index or a key worked out in play may pick any of them.
        if (one) return read(one.value)
        return node.computed ? read(object) : gap(node)
      }
      case 'CallExpression': {
        const name = node.callee.name || node.callee.property?.name
        if (name === 'pick' || name === 'esc') return read(node.arguments[0])
        if (name === 'replace') return read(node.callee.object)
        const fn = node.callee.type === 'Identifier' && !opaque.includes(name) && find(name, node)
        if (fn?.type === 'FunctionDeclaration') return returns(fn, seen)
        return gap(node)
      }
      default:
        return gap(node)
    }
  }

  // ---- Data -----------------------------------------------------------------
  // The plain value of a literal. Functions come back as their nodes, and
  // anything that needs running as undefined.
  function literal(node) {
    if (!node) return undefined
    if (node.type === 'Literal') return node.value
    if (node.type === 'TemplateLiteral' && !node.expressions.length) return node.quasis[0].value.cooked
    if (node.type === 'ArrayExpression') return node.elements.map(literal)
    if (node.type === 'UnaryExpression' && node.operator === '-') return -literal(node.argument)
    if (node.type === 'Identifier') return literal(find(node.name, node)?.init)
    if (node.type === 'ObjectExpression') {
      const out = {}
      for (const p of node.properties) {
        if (p.type === 'SpreadElement') Object.assign(out, literal(p.argument))
        else out[p.key.name ?? p.key.value] = literal(p.value)
      }
      return out
    }
    return isFunction(node) ? node : undefined
  }

  return {
    file,
    text,
    all,
    parents,
    strings,
    literal,
    around,
    meet,
    // A declared table by name.
    value(name) {
      const d = named(name)[0]
      if (!d) throw new Error(file + ' no longer declares ' + name)
      return literal(d.init)
    },
    // Every text a named function, or a function held in data, can return.
    returns(fn) {
      const node = typeof fn === 'string' ? named(fn)[0] : fn
      if (!node) throw new Error(file + ' no longer has ' + fn)
      return returns(node, new Set())
    },
    calls(callee) {
      return all.filter(
        (n) => n.type === 'CallExpression' && (n.callee.name || n.callee.property?.name) === callee,
      )
    },
  }
}
