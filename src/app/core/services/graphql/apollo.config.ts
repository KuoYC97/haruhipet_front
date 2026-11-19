import { inject } from '@angular/core';
import { ApolloLink, InMemoryCache, InMemoryCacheConfig } from '@apollo/client';
import { ErrorLink } from '@apollo/client/link/error';
import { provideApollo } from 'apollo-angular';
import { HttpLink } from 'apollo-angular/http';
import { environment } from '../../../../environments/environment';
import { ApiService } from '../api/api.service';

/**
 * 快取設定：
 * - `keyFields`：本專案主鍵叫 `pk`，指定為各型別的識別鍵（Apollo 預設找 `id`），每筆資料在快取只存一份。
 * - 列表查詢（`Query.pets`、`Query.members`、`Query.admins`、`Query.homevisits`、`Query.basicsvcs`、`Query.extrasvcs`、`Query.codes`、`Query.codeItems`、`Query.appointments`、`Query.speciesPage`、`Query.styles`、`Query.menus`、`Query.svcorders`）`keyArgs: false`：不同篩選、排序、頁碼的結果存在同一格，新結果覆蓋舊結果，
 *   快取只保留最新一次的列表。新增 GraphQL 列表查詢時照此加一條。
 */
export const cacheConfig: InMemoryCacheConfig = {
  typePolicies: {
    Query: {
      fields: {
        pets: { keyArgs: false, merge: (_existing, incoming) => incoming },
        members: { keyArgs: false, merge: (_existing, incoming) => incoming },
        admins: { keyArgs: false, merge: (_existing, incoming) => incoming },
        homevisits: { keyArgs: false, merge: (_existing, incoming) => incoming },
        basicsvcs: { keyArgs: false, merge: (_existing, incoming) => incoming },
        extrasvcs: { keyArgs: false, merge: (_existing, incoming) => incoming },
        codes: { keyArgs: false, merge: (_existing, incoming) => incoming },
        codeItems: { keyArgs: false, merge: (_existing, incoming) => incoming },
        appointments: { keyArgs: false, merge: (_existing, incoming) => incoming },
        speciesPage: { keyArgs: false, merge: (_existing, incoming) => incoming },
        styles: { keyArgs: false, merge: (_existing, incoming) => incoming },
        menus: { keyArgs: false, merge: (_existing, incoming) => incoming },
        svcorders: { keyArgs: false, merge: (_existing, incoming) => incoming },
      },
    },
    Pet: { keyFields: ['pk'] },
    PetMember: { keyFields: ['pk'] },
    Member: { keyFields: ['pk'] },
    Admin: { keyFields: ['pk'] },
    Homevisit: { keyFields: ['pk'] },
    Basicsvc: { keyFields: ['pk'] },
    BasicsvcSpecies: { keyFields: ['pk'] },
    Extrasvc: { keyFields: ['pk'] },
    ExtrasvcSpecies: { keyFields: ['pk'] },
    Code: { keyFields: ['pk'] },
    CodeItem: { keyFields: ['pk'] },
    Appointment: { keyFields: ['pk'] },
    AppointmentItem: { keyFields: ['pk'] },
    AppointmentSvc: { keyFields: ['pk'] },
    PetSpecies: { keyFields: ['pk'] },
    PetVariety: { keyFields: ['pk'] },
    Species: { keyFields: ['pk'] },
    SpeciesSize: { keyFields: ['pk'] },
    SpeciesVariety: { keyFields: ['pk'] },
    SpeciesCoat: { keyFields: ['pk'] },
    Style: { keyFields: ['pk'] },
    StyleItem: { keyFields: ['pk'] },
    StyleSpecies: { keyFields: ['pk'] },
    Menu: { keyFields: ['pk'] },
    Svcorder: { keyFields: ['pk'] },
    SvcorderPet: { keyFields: ['pk'] },
    SvcorderAppointment: { keyFields: ['pk'] },
    SvcorderMember: { keyFields: ['pk'] },
  },
};

/**
 * Apollo（GraphQL 客戶端）設定，在 `app.config.ts` 註冊。
 *
 * - 走 Angular `HttpClient`（`apollo-angular/http`），所以 `auth.interceptor.ts` 的 401 自動登出照常生效。
 * - `withCredentials: true`：與 `ApiService` 相同，靠 HttpOnly cookie 認證。
 * - 錯誤：`errors[]` 顯示 `extensions.detail`，HTTP 錯誤依 status 顯示，提示框同 `ApiService`。
 * - 快取：見 `cacheConfig`。取得策略由各查詢自行指定，列表查詢一律 `network-only`。
 */
export function provideGraphQl() {
  return provideApollo(() => {
    const httpLink = inject(HttpLink);
    const apiService = inject(ApiService);

    const errorLink = new ErrorLink(({ error }) => {
      apiService.notifyGraphQlError(error);
    });

    return {
      link: ApolloLink.from([
        errorLink,
        httpLink.create({ uri: `${environment.apiUrl}/graphql`, withCredentials: true }),
      ]),
      cache: new InMemoryCache(cacheConfig),
    };
  });
}
