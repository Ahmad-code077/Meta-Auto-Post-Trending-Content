import test from 'node:test'
import assert from 'node:assert/strict'
import { buildNotesHref, normalizeTag, parseNotesQuery, validateNoteInput, BODY_MAX, TAG_MAX } from '../lib/notes/query'

test('normalizeTag trims, lowercases and collapses spaces', () => {
    assert.equal(normalizeTag('  Resume  Bullets '), 'resume bullets')
})

test('normalizeTag returns null for blank or missing tags', () => {
    assert.equal(normalizeTag('   '), null)
    assert.equal(normalizeTag(undefined), null)
    assert.equal(normalizeTag(null), null)
})

test('normalizeTag caps the length', () => {
    assert.equal(normalizeTag('a'.repeat(TAG_MAX + 10))?.length, TAG_MAX)
})

test('parseNotesQuery defaults to the active view with no filters', () => {
    assert.deepEqual(parseNotesQuery({}), { q: '', tag: null, view: 'active' })
})

test('parseNotesQuery sanitizes search text and reads tag and view', () => {
    assert.deepEqual(
        parseNotesQuery({ q: 'react,(hooks)%', tag: ' Achievement ', view: 'deleted' }),
        { q: 'react hooks', tag: 'achievement', view: 'deleted' }
    )
})

test('parseNotesQuery falls back to active for unknown views and uses the first array value', () => {
    assert.deepEqual(parseNotesQuery({ view: 'bogus', q: ['one', 'two'] }), { q: 'one', tag: null, view: 'active' })
})

test('buildNotesHref omits defaults and applies changes', () => {
    const base = { q: '', tag: null, view: 'active' as const }
    assert.equal(buildNotesHref(base), '/dashboard/notes')
    assert.equal(buildNotesHref(base, { q: 'aws', tag: 'resume' }), '/dashboard/notes?q=aws&tag=resume')
    assert.equal(buildNotesHref({ q: 'x', tag: 'resume', view: 'deleted' }, { tag: null }), '/dashboard/notes?q=x&view=deleted')
})

test('validateNoteInput requires a body', () => {
    assert.deepEqual(validateNoteInput({ title: 'Hi', body: '   ' }), { ok: false, message: 'Write something in the note' })
})

test('validateNoteInput trims fields and turns blank title and tag into null', () => {
    assert.deepEqual(validateNoteInput({ title: '  ', body: '  Led migration  ', tag: ' ' }), {
        ok: true,
        value: { title: null, body: 'Led migration', tag: null },
    })
})

test('validateNoteInput rejects an oversized body', () => {
    const result = validateNoteInput({ body: 'x'.repeat(BODY_MAX + 1) })
    assert.equal(result.ok, false)
})
