import { protectedProcedure, publicProcedure, router } from "../index";
import { commentRouter } from "./comment";
import { profileRouter } from "./profile";
import { sharingRouter } from "./sharing";
import { todoRouter } from "./todo";
import { videoRouter } from "./video";

export const appRouter = router({
	healthCheck: publicProcedure.query(() => "OK"),
	privateData: protectedProcedure.query(({ ctx }) => ({
		message: "This is private",
		user: ctx.session.user,
	})),
	todo: todoRouter,
	video: videoRouter,
	comment: commentRouter,
	profile: profileRouter,
	sharing: sharingRouter,
});
export type AppRouter = typeof appRouter;
