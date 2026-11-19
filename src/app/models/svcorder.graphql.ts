import { gql } from 'apollo-angular';
import { GraphQlListConfig } from '../core/services/graphql/graphql-page';
import { PayMethod, SvcorderStatus } from './svcorder.model';

/** 服務訂單列表的一列（GraphQL `svcorders`），訂單查詢頁、會員「消費紀錄」與毛孩「美容紀錄」頁籤共用 */
export interface SvcorderRow {
  pk: string;
  svcorderId: string;
  orderDate: string;
  status: SvcorderStatus;
  notifyTime: string | null;
  totalAmount: number | null;
  createTime: string;
  isNew: string;
  payMethod: PayMethod | null;
  appointment: { pk: string; appointmentId: string } | null;
  pet: { pk: string; name: string } | null;
  member: { pk: string; name: string } | null;
}

/** 服務訂單列表（GraphQL `svcorders`）。參數規則見後端 repo `docs/contracts/api-conventions.md` §5「列表查詢」。 */
export const SVCORDERS_QUERY = gql`
  query Svcorders($filters: [ListFilter!], $sort: ListSort, $page: Int!, $size: Int!) {
    svcorders(filters: $filters, sort: $sort, page: $page, size: $size) {
      total
      items {
        pk
        svcorderId
        orderDate
        status
        notifyTime
        totalAmount
        createTime
        isNew
        payMethod
        appointment {
          pk
          appointmentId
        }
        pet {
          pk
          name
        }
        member {
          pk
          name
        }
      }
    }
  }
`;

export const SVCORDER_LIST: GraphQlListConfig = {
  query: SVCORDERS_QUERY,
  field: 'svcorders',
  sortable: ['status', 'orderDate', 'createTime', 'svcorderId', 'totalAmount', 'appointment.appointmentId', 'pet.name'],
};

/** 列出指定毛孩或會員的訂單，排除取消（pet.md C-10、member.md C-7） */
export function svcorderHistoryArgs(field: 'petUid' | 'memberUid', pk: string): Record<string, unknown> {
  return {
    filters: [
      { field, op: 'EQ', value: pk },
      { field: 'status', op: 'NE', value: 'CANCELLED' },
    ],
  };
}

/** 訂單查詢頁：列出指定服務日期的全部訂單（含取消，svcorder.md D-1） */
export function svcorderDateArgs(orderDate: string): Record<string, unknown> {
  return { filters: [{ field: 'orderDate', op: 'EQ', value: orderDate }] };
}
