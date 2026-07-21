import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import MockAdapter from 'axios-mock-adapter';
import axios from 'axios';
import { AUTH_ROUTES } from '@/shared/config/apiRoutes';
import { apiClient } from './client';

describe('apiClient refresh-retry interceptor', () => {
  let mock: MockAdapter;
  let globalMock: MockAdapter;

  beforeEach(() => {
    // apiClient's interceptor calls a *new* `axios.post` for the refresh
    // request (not `apiClient`), so both the instance and the global axios
    // module need mocking.
    mock = new MockAdapter(apiClient);
    globalMock = new MockAdapter(axios);
  });

  afterEach(() => {
    mock.restore();
    globalMock.restore();
  });

  it('retries the original request after a single refresh on 401', async () => {
    let meCalls = 0;
    mock.onGet('/users/me').reply(() => {
      meCalls += 1;
      return meCalls === 1 ? [401] : [200, { id: '1' }];
    });
    globalMock.onPost(new RegExp(`${AUTH_ROUTES.REFRESH}$`)).reply(200);

    const response = await apiClient.get('/users/me');

    expect(response.status).toBe(200);
    expect(response.data).toEqual({ id: '1' });
    expect(meCalls).toBe(2);
    expect(globalMock.history.post?.length).toBe(1);
  });

  it('triggers only one refresh call for two concurrent 401s (single-flight)', async () => {
    const meCallCounts: Record<string, number> = { '/users/me': 0, '/entries': 0 };
    mock.onGet('/users/me').reply(() => {
      meCallCounts['/users/me'] += 1;
      return meCallCounts['/users/me'] === 1 ? [401] : [200, { id: '1' }];
    });
    mock.onGet('/entries').reply(() => {
      meCallCounts['/entries'] += 1;
      return meCallCounts['/entries'] === 1 ? [401] : [200, { entries: [] }];
    });
    globalMock.onPost(new RegExp(`${AUTH_ROUTES.REFRESH}$`)).reply(200);

    const [meResponse, entriesResponse] = await Promise.all([
      apiClient.get('/users/me'),
      apiClient.get('/entries'),
    ]);

    expect(meResponse.status).toBe(200);
    expect(entriesResponse.status).toBe(200);
    expect(globalMock.history.post?.length).toBe(1);
  });

  it('rejects the original request when refresh itself fails (no retry loop)', async () => {
    mock.onGet('/users/me').reply(401);
    globalMock.onPost(new RegExp(`${AUTH_ROUTES.REFRESH}$`)).reply(401);

    await expect(apiClient.get('/users/me')).rejects.toMatchObject({
      response: { status: 401 },
    });
    expect(globalMock.history.post?.length).toBe(1);
  });

  it('does not attempt refresh on a 401 from /auth/login', async () => {
    mock.onPost(AUTH_ROUTES.LOGIN).reply(401);
    globalMock.onPost(new RegExp(`${AUTH_ROUTES.REFRESH}$`)).reply(200);

    await expect(
      apiClient.post(AUTH_ROUTES.LOGIN, { email: 'a@a.com', password: 'x' })
    ).rejects.toMatchObject({ response: { status: 401 } });
    expect(
      globalMock.history.post?.filter((r) => r.url?.includes(AUTH_ROUTES.REFRESH)).length
    ).toBe(0);
  });

  it('does not attempt refresh on a 401 from /auth/register', async () => {
    mock.onPost(AUTH_ROUTES.REGISTER).reply(401);
    globalMock.onPost(new RegExp(`${AUTH_ROUTES.REFRESH}$`)).reply(200);

    await expect(
      apiClient.post(AUTH_ROUTES.REGISTER, { email: 'a@a.com', password: 'x' })
    ).rejects.toMatchObject({ response: { status: 401 } });
    expect(
      globalMock.history.post?.filter((r) => r.url?.includes(AUTH_ROUTES.REFRESH)).length
    ).toBe(0);
  });
});
