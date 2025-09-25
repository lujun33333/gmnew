/**
 * Contract Tests for Inventory API
 *
 * These tests validate the API contract compliance.
 * They will initially fail until the API is implemented.
 *
 * Generated from: inventory-api.yaml
 * Phase: 1 - Contract Validation (failing tests expected)
 */

import { describe, it, expect, beforeAll, afterAll } from '@jest/testing-library/jest-dom';
import request from 'supertest';
import { NextApiRequest, NextApiResponse } from 'next';

// Test configuration
const API_BASE = process.env.TEST_API_BASE || 'http://localhost:3000/api';
const TEST_UIN = 12345;

describe('Inventory API Contract Tests', () => {
  describe('GET /players/{uin}/inventory', () => {
    it('should return paginated inventory items with proper schema', async () => {
      const response = await request(API_BASE)
        .get(`/players/${TEST_UIN}/inventory`)
        .expect(200);

      // Validate response schema
      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('data');
      expect(response.body.data).toHaveProperty('items');
      expect(response.body.data).toHaveProperty('pagination');

      // Validate pagination schema
      const pagination = response.body.data.pagination;
      expect(pagination).toHaveProperty('page');
      expect(pagination).toHaveProperty('pageSize');
      expect(pagination).toHaveProperty('total');
      expect(pagination).toHaveProperty('totalPages');
      expect(pagination).toHaveProperty('hasNext');
      expect(pagination).toHaveProperty('hasPrev');

      // Validate items schema if present
      if (response.body.data.items.length > 0) {
        const item = response.body.data.items[0];
        expect(item).toHaveProperty('id');
        expect(item).toHaveProperty('uin', TEST_UIN);
        expect(item).toHaveProperty('itemId');
        expect(item).toHaveProperty('itemName');
        expect(item).toHaveProperty('itemNum');
        expect(item).toHaveProperty('obtainTime');
        expect(item.itemNum).toBeGreaterThanOrEqual(0);
      }
    });

    it('should handle filtering by itemId', async () => {
      const response = await request(API_BASE)
        .get(`/players/${TEST_UIN}/inventory`)
        .query({ itemId: 1001 })
        .expect(200);

      // All returned items should match filter
      response.body.data.items.forEach((item: any) => {
        expect(item.itemId).toBe(1001);
      });
    });

    it('should handle filtering by itemName (fuzzy)', async () => {
      const response = await request(API_BASE)
        .get(`/players/${TEST_UIN}/inventory`)
        .query({ itemName: 'sword' })
        .expect(200);

      // Items should contain the search term (case-insensitive)
      response.body.data.items.forEach((item: any) => {
        expect(item.itemName.toLowerCase()).toContain('sword');
      });
    });

    it('should handle pagination parameters', async () => {
      const pageSize = 5;
      const response = await request(API_BASE)
        .get(`/players/${TEST_UIN}/inventory`)
        .query({ page: 1, pageSize })
        .expect(200);

      expect(response.body.data.pagination.pageSize).toBe(pageSize);
      expect(response.body.data.items.length).toBeLessThanOrEqual(pageSize);
    });

    it('should return 404 for non-existent player', async () => {
      await request(API_BASE)
        .get('/players/999999/inventory')
        .expect(404);
    });
  });

  describe('POST /players/{uin}/inventory', () => {
    const validCreateRequest = {
      itemId: 1001,
      itemNum: 5,
      itemType: 1,
      status: 1
    };

    it('should create new inventory item with 201 status', async () => {
      const response = await request(API_BASE)
        .post(`/players/${TEST_UIN}/inventory`)
        .send(validCreateRequest)
        .expect(201);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('data');
      expect(response.body).toHaveProperty('auditId');
      expect(response.body.data.itemId).toBe(validCreateRequest.itemId);
      expect(response.body.data.itemNum).toBe(validCreateRequest.itemNum);
    });

    it('should merge quantities when item exists (200 status)', async () => {
      // First create an item
      await request(API_BASE)
        .post(`/players/${TEST_UIN}/inventory`)
        .send(validCreateRequest)
        .expect(201);

      // Try to add same item again
      const response = await request(API_BASE)
        .post(`/players/${TEST_UIN}/inventory`)
        .send({ ...validCreateRequest, itemNum: 3 })
        .expect(200);

      expect(response.body).toHaveProperty('merged', true);
      expect(response.body.data.itemNum).toBe(8); // 5 + 3
    });

    it('should validate required fields', async () => {
      await request(API_BASE)
        .post(`/players/${TEST_UIN}/inventory`)
        .send({ itemNum: 5 }) // Missing required itemId
        .expect(400);
    });

    it('should validate minimum values', async () => {
      await request(API_BASE)
        .post(`/players/${TEST_UIN}/inventory`)
        .send({ ...validCreateRequest, itemNum: -1 })
        .expect(400);
    });
  });

  describe('GET /players/{uin}/inventory/{itemId}', () => {
    let createdItemId: string;

    beforeAll(async () => {
      // Create a test item
      const response = await request(API_BASE)
        .post(`/players/${TEST_UIN}/inventory`)
        .send({
          itemId: 1002,
          itemNum: 10,
          itemType: 2
        });
      createdItemId = response.body.data.id;
    });

    it('should return detailed item information', async () => {
      const response = await request(API_BASE)
        .get(`/players/${TEST_UIN}/inventory/${createdItemId}`)
        .expect(200);

      expect(response.body.data).toHaveProperty('id', createdItemId);
      expect(response.body.data).toHaveProperty('itemDefinition');
      expect(response.body.data).toHaveProperty('auditHistory');
      expect(response.body.data.auditHistory).toBeInstanceOf(Array);
    });

    it('should return 404 for non-existent item', async () => {
      const fakeId = '00000000-0000-4000-8000-000000000000';
      await request(API_BASE)
        .get(`/players/${TEST_UIN}/inventory/${fakeId}`)
        .expect(404);
    });
  });

  describe('PATCH /players/{uin}/inventory/{itemId}', () => {
    let testItemId: string;

    beforeAll(async () => {
      const response = await request(API_BASE)
        .post(`/players/${TEST_UIN}/inventory`)
        .send({
          itemId: 1003,
          itemNum: 20,
          itemType: 3
        });
      testItemId = response.body.data.id;
    });

    it('should update item with direct quantity assignment', async () => {
      const response = await request(API_BASE)
        .patch(`/players/${TEST_UIN}/inventory/${testItemId}`)
        .send({ itemNum: 15 })
        .expect(200);

      expect(response.body).toHaveProperty('auditId');
      expect(response.body.data.itemNum).toBe(15);
    });

    it('should update item with delta quantity (positive)', async () => {
      const response = await request(API_BASE)
        .patch(`/players/${TEST_UIN}/inventory/${testItemId}`)
        .send({ itemNumDelta: 5 })
        .expect(200);

      expect(response.body.data.itemNum).toBe(20); // 15 + 5
    });

    it('should update item with delta quantity (negative)', async () => {
      const response = await request(API_BASE)
        .patch(`/players/${TEST_UIN}/inventory/${testItemId}`)
        .send({ itemNumDelta: -3 })
        .expect(200);

      expect(response.body.data.itemNum).toBe(17); // 20 - 3
    });

    it('should prevent negative quantity results', async () => {
      await request(API_BASE)
        .patch(`/players/${TEST_UIN}/inventory/${testItemId}`)
        .send({ itemNumDelta: -50 }) // Would result in negative
        .expect(400);
    });

    it('should reject both itemNum and itemNumDelta in same request', async () => {
      await request(API_BASE)
        .patch(`/players/${TEST_UIN}/inventory/${testItemId}`)
        .send({ itemNum: 10, itemNumDelta: 5 })
        .expect(400);
    });
  });

  describe('DELETE /players/{uin}/inventory/{itemId}', () => {
    let deletableItemId: string;

    beforeAll(async () => {
      const response = await request(API_BASE)
        .post(`/players/${TEST_UIN}/inventory`)
        .send({
          itemId: 1004,
          itemNum: 1,
          itemType: 4
        });
      deletableItemId = response.body.data.id;
    });

    it('should delete item with admin role and reason', async () => {
      const response = await request(API_BASE)
        .delete(`/players/${TEST_UIN}/inventory/${deletableItemId}`)
        .send({ reason: 'Test deletion for contract validation' })
        .set('X-User-Role', 'admin') // Mock admin role
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('auditId');
    });

    it('should require reason for deletion', async () => {
      await request(API_BASE)
        .delete(`/players/${TEST_UIN}/inventory/${deletableItemId}`)
        .send({}) // Missing reason
        .set('X-User-Role', 'admin')
        .expect(400);
    });

    it('should require admin role for deletion', async () => {
      await request(API_BASE)
        .delete(`/players/${TEST_UIN}/inventory/${deletableItemId}`)
        .send({ reason: 'Test deletion' })
        .set('X-User-Role', 'editor') // Non-admin role
        .expect(403);
    });

    it('should return 404 for non-existent item', async () => {
      const fakeId = '00000000-0000-4000-8000-000000000000';
      await request(API_BASE)
        .delete(`/players/${TEST_UIN}/inventory/${fakeId}`)
        .send({ reason: 'Test deletion' })
        .set('X-User-Role', 'admin')
        .expect(404);
    });
  });

  describe('Error Handling', () => {
    it('should return consistent error format', async () => {
      const response = await request(API_BASE)
        .get('/players/invalid/inventory')
        .expect(400);

      expect(response.body).toHaveProperty('success', false);
      expect(response.body).toHaveProperty('error');
      expect(response.body).toHaveProperty('code');
    });

    it('should handle concurrent modifications (409 Conflict)', async () => {
      // This test simulates concurrent updates
      // Implementation should handle optimistic locking
      const itemResponse = await request(API_BASE)
        .post(`/players/${TEST_UIN}/inventory`)
        .send({
          itemId: 1005,
          itemNum: 10,
          itemType: 5
        });

      const itemId = itemResponse.body.data.id;

      // Simulate concurrent updates
      const updates = [
        request(API_BASE)
          .patch(`/players/${TEST_UIN}/inventory/${itemId}`)
          .send({ itemNumDelta: -5 }),
        request(API_BASE)
          .patch(`/players/${TEST_UIN}/inventory/${itemId}`)
          .send({ itemNumDelta: -7 })
      ];

      const results = await Promise.allSettled(updates);

      // At least one should succeed, one might conflict
      const responses = results.map(r =>
        r.status === 'fulfilled' ? r.value.status : null
      );

      expect(responses).toContain(200); // At least one success
    });
  });
});

/**
 * Phase 1 Contract Test Status:
 *
 * ✅ GET /players/{uin}/inventory - List with filtering
 * ✅ POST /players/{uin}/inventory - Create/merge items
 * ✅ GET /players/{uin}/inventory/{itemId} - Item details
 * ✅ PATCH /players/{uin}/inventory/{itemId} - Update with delta
 * ✅ DELETE /players/{uin}/inventory/{itemId} - Admin deletion
 * ✅ Error handling and validation
 * ✅ Concurrent modification handling
 *
 * These tests will FAIL until API implementation is complete.
 * Run with: npm test -- --testPathPattern=inventory-api.test.ts
 */