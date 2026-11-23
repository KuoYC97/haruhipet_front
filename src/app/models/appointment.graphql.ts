import { Injectable, inject } from '@angular/core';
import { Apollo, gql } from 'apollo-angular';
import { Observable, map } from 'rxjs';
import { GraphQlListConfig } from '../core/services/graphql/graphql-page';
import { AppointmentEntity } from './appointment.model';

/** 預約列表一列的欄位：查詢頁、首頁行事曆、存檔時段比對共用 */
const APPOINTMENT_FIELDS = `
  pk
  appointmentId
  petUid
  apptDate
  apptTime
  estMin
  svcPlace
  status
  pet {
    pk
    name
    member {
      pk
      name
    }
    species {
      pk
      name
    }
    variety {
      pk
      name
    }
  }
  items {
    pk
    svcType
    basicsvc {
      pk
      name
    }
    extrasvc {
      pk
      name
    }
  }
`;

/** 預約查詢頁（GraphQL `appointments`，後端分頁）。參數規則見後端 repo `docs/contracts/api-conventions.md` §5「列表查詢」。 */
export const APPOINTMENTS_QUERY = gql`
  query Appointments($filters: [ListFilter!], $sort: ListSort, $page: Int!, $size: Int!) {
    appointments(filters: $filters, sort: $sort, page: $page, size: $size) {
      total
      items {
        ${APPOINTMENT_FIELDS}
      }
    }
  }
`;

export const APPOINTMENT_LIST: GraphQlListConfig = {
  query: APPOINTMENTS_QUERY,
  field: 'appointments',
  sortable: ['status', 'apptDate', 'apptTime', 'appointmentId', 'svcPlace', 'estMin'],
};

/** 預約查詢頁：指定日期時只列該日預約；日期為空字串時不篩選，列出全部（appointment.md D-1） */
export function appointmentDateArgs(apptDate: string): Record<string, unknown> {
  if (!apptDate) return {};
  return { filters: [{ field: 'apptDate', op: 'EQ', value: apptDate }] };
}

/** 某日全部預約（GraphQL `appointmentsOfDay`，不分頁），依預約時間排序 */
export const APPOINTMENTS_OF_DAY_QUERY = gql`
  query AppointmentsOfDay($apptDate: String!) {
    appointmentsOfDay(apptDate: $apptDate) {
      ${APPOINTMENT_FIELDS}
    }
  }
`;

/** 查某日全部預約：首頁行事曆與預約存檔前的時段比對（appointment.md C-7）共用 */
@Injectable({ providedIn: 'root' })
export class AppointmentDayService {
  private apollo = inject(Apollo);

  /** `apptDate` 為 `yyyy-MM-dd` */
  ofDay(apptDate: string): Observable<AppointmentEntity[]> {
    return this.apollo
      .query<{ appointmentsOfDay: AppointmentEntity[] }>({
        query: APPOINTMENTS_OF_DAY_QUERY,
        variables: { apptDate },
        fetchPolicy: 'network-only',
      })
      .pipe(map((result) => result.data?.appointmentsOfDay ?? []));
  }
}
