import {
  ChangeDetectionStrategy, ChangeDetectorRef, Component, inject, OnDestroy, OnInit,
} from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { RouteObserver } from '@firestitch/core';
import { FsMessage, MessageMode } from '@firestitch/message';
import { SigninService } from '@firestitch/signin';

import { Subject } from 'rxjs';
import { switchMap, takeUntil, tap } from 'rxjs/operators';

import { FS_INVITE_CONFIG } from '../../../../injectors';
import { FsInviteConfig } from '../../../../interfaces';
import { InviteData } from '../../data';
import { FsSkeletonModule } from '@firestitch/skeleton';
import { FormsModule } from '@angular/forms';
import { FsFormModule } from '@firestitch/form';
import { MatCard, MatCardHeader, MatCardTitle, MatCardContent } from '@angular/material/card';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatButton } from '@angular/material/button';


@Component({
    templateUrl: './invite.component.html',
    styleUrls: ['./invite.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: true,
    imports: [
        FsSkeletonModule,
        FormsModule,
        FsFormModule,
        MatCard,
        MatCardHeader,
        MatCardTitle,
        MatCardContent,
        MatFormField,
        MatLabel,
        MatInput,
        MatButton,
        RouterLink,
    ],
})
export class InviteComponent implements OnInit, OnDestroy {

  public invite = null;
  public invite$: RouteObserver<any>;
  /** The person signed in, offered to accept as themselves */
  public signedInEmail: string | null = null;

  private _destroy$ = new Subject<void>();
  private _route = inject(ActivatedRoute);
  private _inviteData = inject(InviteData);
  private _router = inject(Router);
  private _message = inject(FsMessage);
  private _cdRef = inject(ChangeDetectorRef);
  private _signinService = inject(SigninService);
  private _config: FsInviteConfig = inject(FS_INVITE_CONFIG, { optional: true });

  public ngOnInit(): void {
    this.signedInEmail = this._config?.signedInEmail?.() || null;

    this.invite$ = new RouteObserver(this._route, 'invite');
    this.invite$
      .pipe(
        takeUntil(this._destroy$),
      )
      .subscribe((invite) => {
        this.invite = invite;
        this._cdRef.markForCheck();
        this._processInviteError();
      });
  }

  public ngOnDestroy(): void {
    this._destroy$.next();
    this._destroy$.complete();
  }

  public save = () => {
    return this._inviteData.email({
      guid: this.invite.guid,
      email: this.invite.email,
    })
      .pipe(
        tap((exists) => {
          if (exists) {
            this._router.navigate(['signin'], {
              queryParams: {
                email: this.invite.email,
                ...(this._config?.oneTimeCode ? { oneTimeCode: 1 } : {}),
              },
              relativeTo: this._route,
            });
          } else {
            this._router.navigate(['signup'], {
              queryParams: { email: this.invite.email },
              relativeTo: this._route,
            });
          }
        }),
      );
  };

  /** Accepts the invite as the person signed in, who is signed in again with what it grants */
  public accept = () => {
    return this._inviteData.use(this.invite.guid)
      .pipe(
        switchMap((response) => this._signinService.processSignin(response, null)),
      );
  };

  private _processInviteError(): void {
    if (!this.invite || this.invite.error) {
      this._router.navigate(['/signin']);
    }

    if (this.invite && this.invite.error) {
      switch (this.invite.error.code) {
        case 450:
          this._message.error(this.invite.error.message, {
            mode: MessageMode.Dialog,
          });
          break;
      }
    }
  }

}
