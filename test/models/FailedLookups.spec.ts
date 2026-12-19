import * as os from 'node:os';

import _ from 'lodash';
import * as mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

import FailedLookups from '../../src/models/FailedLookups';

let mongod: MongoMemoryServer;

describe('Failed Lookups Model', () => {
  beforeAll(async() => {
    mongod = await MongoMemoryServer.create();
    const mongoUrl = mongod.getUri();
    process.env.MONGO_URL = mongoUrl;
    await mongoose.connect(mongoUrl, {
      // Workaround for NODE-7832 / mongodb driver 7.6+ dynamic import('os') in Jest VM
      runtimeAdapters: { os }
    });
    mongoose.set('strictQuery', true);
  });

  afterAll(async() => {
    await mongoose.disconnect();
  });

  it('should require title', async() => {
    let err: Error;
    try {
      await FailedLookups.create({});
    } catch (e) {
      err = e;
    }
    expect(err.message).toBe('FailedLookups validation failed: title: Path `title` is required.');
  });

  describe('Indexes', () => {
    it('should use index when finding by title', async() => {
      await FailedLookups.init();
      await FailedLookups.create({ title: 'Jackass 2' });
      const response = await FailedLookups.findOne({ title: 'Jackass 2' }, {}, { explain: true }).exec();

      // https://www.mongodb.com/docs/manual/tutorial/analyze-query-plan/
      expect(_.get(response, ['executionStats', 'nReturned'])).toEqual(1);
      expect(_.get(response, ['executionStats', 'totalKeysExamined'])).toEqual(1);
      expect(_.get(response, ['executionStats', 'totalDocsExamined'])).toEqual(1);
    });
  });
});
