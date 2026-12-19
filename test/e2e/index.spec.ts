import * as os from 'node:os';

import axios from 'axios';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

import app, { PORT } from '../../src/app';
import TMDBConfiguration, { TMDBConfigurationInterface } from '../../src/models/TMDBConfiguration';
import { tmdb } from '../../src/services/tmdb-api';
import _ from 'lodash';

interface UmsApiAxiosResponse  {
  status: number;
  data?: object;
  headers?: object;
}

interface UmsApiConfigurationAxiosResponse  {
  status: number;
  data: TMDBConfigurationInterface;
  headers?: object;
}

const appUrl = 'http://localhost:3000';
let server;
let mongod: MongoMemoryServer;

describe('Info endpoint', () => {
  beforeAll((done) => {
    MongoMemoryServer.create()
      .then((value) => {
        mongod = value;
        const mongoUrl = mongod.getUri();
        process.env.MONGO_URL = mongoUrl;
        return mongoose.connect(mongoUrl, {
          // Workaround for NODE-7832 / mongodb driver 7.6+ dynamic import('os') in Jest VM
          runtimeAdapters: { os }
        });
      })
      .then(() => {
        mongoose.set('strictQuery', true);
        server = app.listen(PORT, () => {
          done();
        });
      });
  });

  beforeEach(async() => {
    await TMDBConfiguration.deleteMany({});
  });

  afterAll(async() => {
    server.close();
    await new Promise((resolve) => setTimeout(() => resolve(_.noop), 500)); // avoid jest open handle error
    await mongoose.connection.dropDatabase();
  });

  describe('root endpoint', () => {
    it('should return OK status', async() => {
      const response = await axios.get(`${appUrl}`) as UmsApiAxiosResponse;
      expect(response.data).toHaveProperty('status', 'OK');
    });
  });

  describe('API configuration endpoint', () => {
    it('should return configuration and store it', async() => {
      const spyGetFromTmdb = jest.spyOn(tmdb, 'configuration');
      const response = await axios.get(`${appUrl}/api/configuration`) as UmsApiConfigurationAxiosResponse;
      expect(response.data).toHaveProperty('imageBaseURL');
      expect(response.data.imageBaseURL).toContain('https://image.tmdb.org/');
      expect(spyGetFromTmdb).toHaveBeenCalledTimes(1);
    });

    it('should return configuration from in-memory on multiple call', async() => {
      const spyGetFromTmdb = jest.spyOn(tmdb, 'configuration');
      const response = await axios.get(`${appUrl}/api/configuration`) as UmsApiConfigurationAxiosResponse;
      expect(response.data).toHaveProperty('imageBaseURL');
      expect(response.data.imageBaseURL).toContain('https://image.tmdb.org/');
      expect(spyGetFromTmdb).toHaveBeenCalledTimes(0);
    });
  });

  describe('API subversions endpoint', () => {
    it('should return subversions', async() => {
      const response = await axios.get(`${appUrl}/api/subversions`) as UmsApiAxiosResponse;
      expect(response.data).toHaveProperty('collection');
      expect(response.data).toHaveProperty('configuration');
      expect(response.data).toHaveProperty('localize');
      expect(response.data).toHaveProperty('season');
      expect(response.data).toHaveProperty('series');
      expect(response.data).toHaveProperty('video');
    });
  });

});
