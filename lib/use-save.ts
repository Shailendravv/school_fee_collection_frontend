import { useMutation, useQueryClient } from "@tanstack/react-query";

interface SaveOptions<TResult> {
  /** Query keys to reload afterwards, whether or not it worked: a refusal can mean stale data. */
  invalidates: string[];
  onSaved: (result: TResult) => void;
}

export function useSave<TValues, TResult>(
  save: (values: TValues) => Promise<TResult>,
  { invalidates, onSaved }: SaveOptions<TResult>,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: save,
    onSuccess: onSaved,
    onSettled: () => {
      for (const key of invalidates) void queryClient.invalidateQueries({ queryKey: [key] });
    },
  });
}
