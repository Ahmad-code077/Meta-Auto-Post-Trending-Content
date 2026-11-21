import test from 'node:test'
import assert from 'node:assert/strict'
import { escapeLikePattern, splitOverlap, type RecruiterOverlapJob } from '../lib/jobs/recruiter-overlap'

function job(overrides: Partial<RecruiterOverlapJob> = {}): RecruiterOverlapJob {
    return { id: 'job-1', title: 'Backend Engineer', company: 'Acme', status: 'sent', sent_at: '2026-11-01T10:00:00.000Z', ...overrides }
}

test('escapeLikePattern leaves a plain address unchanged', () => {
    assert.equal(escapeLikePattern('careers@acme.com'), 'careers@acme.com')
})

test('escapeLikePattern escapes an underscore so it is not a single-character wildcard', () => {
    assert.equal(escapeLikePattern('jane_doe@acme.com'), 'jane\\_doe@acme.com')
})

test('escapeLikePattern escapes percent and backslash', () => {
    assert.equal(escapeLikePattern('a%b\\c'), 'a\\%b\\\\c')
})

test('splitOverlap puts sent jobs in applied and unsent ones in inProgress', () => {
    const result = splitOverlap([
        job({ id: 'sent', sent_at: '2026-11-01T10:00:00.000Z' }),
        job({ id: 'draft', status: 'draft_created', sent_at: null }),
    ])
    assert.deepEqual(result.applied.map((j) => j.id), ['sent'])
    assert.deepEqual(result.inProgress.map((j) => j.id), ['draft'])
})

test('splitOverlap with nothing sent has no applied jobs', () => {
    const result = splitOverlap([job({ sent_at: null, status: 'new' })])
    assert.equal(result.applied.length, 0)
    assert.equal(result.inProgress.length, 1)
})

test('splitOverlap with everything sent has nothing in progress', () => {
    const result = splitOverlap([job({ id: 'a' }), job({ id: 'b' })])
    assert.equal(result.applied.length, 2)
    assert.equal(result.inProgress.length, 0)
})
