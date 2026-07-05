import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { AuthUser } from '../decorators';

export interface JwtPayload {
  sub: string;
  roles: string[];
  phone?: string;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(config: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.get<string>('jwt.accessSecret') ?? 'dev-access-secret-change-me',
    });
  }

  /** Whatever this returns becomes `request.user`. */
  validate(payload: JwtPayload): AuthUser {
    return {
      userId: payload.sub,
      roles: payload.roles ?? [],
      phone: payload.phone,
    };
  }
}
